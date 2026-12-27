from here import *
import runpy; B = runpy.run_path('norway.py', run_name='__main__')['B']; from pack import pack; import roles_norway; roles_norway.norway(B); pack(B, ART + 'norway/', MAP + 'norway.map.js')
