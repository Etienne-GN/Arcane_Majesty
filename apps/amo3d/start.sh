#!/usr/bin/env bash
# Start the Arcane Majesty 3D dev server (vite, :5190) as the systemd user service — survives closing the terminal.
# Stop: systemctl --user stop amo3d-dev · log: journalctl --user -u amo3d-dev -f
systemctl --user daemon-reload
systemctl --user restart amo3d-dev
sleep 3
systemctl --user --no-pager status amo3d-dev | head -5
echo "Game: http://localhost:5190/  (LAN: http://$(hostname -I | awk '{print $1}'):5190/)"
