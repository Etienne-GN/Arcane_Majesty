#!/usr/bin/env bash
# Stop the Arcane Majesty 3D dev server (the amo3d-dev systemd user service). Start it again: ./start.sh
systemctl --user stop amo3d-dev
systemctl --user is-active amo3d-dev >/dev/null && echo "Still running?" || echo "Dev server stopped."
