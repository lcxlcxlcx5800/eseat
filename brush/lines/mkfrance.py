from here import *
import runpy; B = runpy.run_path('france.py', run_name='__main__')['B']; from pack import pack; import roles_france; roles_france.france(B); pack(B, ART + 'france/', MAP + 'france.map.js')
