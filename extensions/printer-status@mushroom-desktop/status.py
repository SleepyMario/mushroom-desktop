"""Read-only Brother printer status. Called by the desktop widget."""
import asyncio
import json
import sys
from brother import Brother

async def read():
    printer = await Brother.create(sys.argv[1], printer_type="ink")
    try:
        data = await printer.async_update()
        return {"model": printer.model, "status": data.status,
                "errors": data.printer_errors,
                "ink": {c: getattr(data, c + "_ink_remaining", None)
                        for c in ("black", "cyan", "magenta", "yellow")}}
    finally:
        printer.shutdown()

try:
    print(json.dumps(asyncio.run(asyncio.wait_for(read(), 12))))
except Exception:
    print(json.dumps({"status": "unavailable", "ink": {}, "errors": []}))
    sys.exit(1)
