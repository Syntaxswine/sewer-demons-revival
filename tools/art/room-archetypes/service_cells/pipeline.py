"""One foreground rebuild of new service files; accepted first-shell stays fixed."""
import subprocess
import build,handoff,check,review,gallery
from build import ROOT

for operation in [build.build,handoff.build,check.build]:operation()
subprocess.run(['node','tools/art/room-archetypes/service_cells/schema.mjs'],cwd=ROOT,check=True)
review.build()
gallery.build()
