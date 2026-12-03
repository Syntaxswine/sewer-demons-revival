"""Read exact regular resources, including long Windows paths, without alias traversal."""
from pathlib import Path,PurePosixPath
import os,stat

def extended(path):
    value=os.path.abspath(path)
    if os.name=='nt' and not value.startswith('\\\\?\\'):
        value='\\\\?\\UNC\\'+value[2:] if value.startswith('\\\\') else '\\\\?\\'+value
    return Path(value)

def canonical_root(path):
    value=extended(path)
    info=value.lstat()
    if not stat.S_ISDIR(info.st_mode) or stat.S_ISLNK(info.st_mode) or getattr(info,'st_file_attributes',0)&0x400:
        raise ValueError('Use an actual artifact directory, not an alias.')
    return value.resolve(strict=True)

def checked_resource(root,relative):
    if not isinstance(relative,str) or '\\' in relative or ':' in relative or relative.startswith('/'):
        raise ValueError('Use a relative portable resource path.')
    parts=relative.split('/')
    if not parts or any(p in ('','.','..') for p in parts):
        raise ValueError('Empty/parent resource components are unsupported.')
    current=root
    for part in parts:
        current=current/part;info=current.lstat()
        if stat.S_ISLNK(info.st_mode) or getattr(info,'st_file_attributes',0)&0x400:
            raise ValueError('Artifact resource aliases are unsupported.')
    if not stat.S_ISREG(info.st_mode) or info.st_nlink!=1 or not current.resolve(strict=True).is_relative_to(root):
        raise ValueError('Use one regular, contained artifact resource.')
    return current
