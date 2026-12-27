from here import *
import runpy; B = runpy.run_path('swiss.py', run_name='__main__')['B']; from pack import pack; import roles_swiss; roles_swiss.swiss(B); pack(B, ART + 'swiss/', MAP + 'swiss.map.js')
