"""One foreground, Git-free rebuild of the bounded A5 checkpoint."""
import build_shell,build_catalogue,author_geometry,export_c6,check_authoring,review_views
import subprocess
import review_page
import visual_manifest
from build_shell import ROOT

for operation in [build_shell.build,build_catalogue.build,author_geometry.build,export_c6.build,visual_manifest.build,
                  check_authoring.check,review_views.build]:
    operation()
subprocess.run(['node','tools/art/room-archetypes/check_c6.mjs'],cwd=ROOT,check=True)
review_page.build()
