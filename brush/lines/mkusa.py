from here import *
import runpy, sys; m = runpy.run_path('usa.py', run_name='__main__'); B = m['B']; from pack import pack; import roles_us; roles_us.usa(B); pack(B, ART + 'usa/', MAP + 'usa.map.js')
