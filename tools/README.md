# Art tools

These scripts draw the room. Run them from this folder (Python 3, numpy, Pillow):

```bash
for m in day golden night; do MODE=$m OUTD=../assets python3 make_room_site.py; done
python3 make_remote.py      # remote sprite + rotated frames (writes to site_assets/; copy remote_sheet.png to ../assets)
python3 gen_layout.py       # rebuilds ../js/layout.js from the hit map
```
