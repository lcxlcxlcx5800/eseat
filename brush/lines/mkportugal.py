from here import *
import runpy; B = runpy.run_path('portugal.py', run_name='__main__')['B']; from pack import pack; import roles_portugal; roles_portugal.portugal(B); pack(B, ART + 'portugal/', MAP + 'portugal.map.js')
