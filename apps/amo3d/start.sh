#!/usr/bin/env bash
# Start the Arcane Majesty 3D dev server (vite, :5190) as the systemd user service — survives closing the terminal.
# Stop: systemctl --user stop amo3d-dev · log: journalctl --user -u amo3d-dev -f
systemctl --user daemon-reload
systemctl --user restart amo3d-dev
sleep 3
systemctl --user --no-pager status amo3d-dev | head -5
echo "Game: http://localhost:5190/  (LAN: http://$(ip -4 route get 1 | awk '{print $7; exit}'):5190/)"
