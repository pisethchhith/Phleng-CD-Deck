"""Double-click to open the CD deck. Needs Python 3; shows no command window."""
import os
import runpy

runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)), "server.py"), run_name="__main__")