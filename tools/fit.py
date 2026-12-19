"""Fit V0 opening landmarks at 640 x 360. Requires numpy and scipy.
Run as python tools/fit.py with optional --free-fov for the competing model.
Camera height fixes metric scale. A robust prior discourages implausible widths.
"""
import sys
from scipy.optimize import least_squares
from math import sin,cos,tan,pi
import numpy as np
# Variables camera x,z yaw pitch vFOV, partition x,z(low), arch center,width, chandelier x,z cabinet z door x,w
init=[-12.7,.41,2.06,-.02,70, -8.02,-1,2.95,1.86, -10.4,2.3,.4, -10.62,2.12]
lo=[-13.1,-.27,1.75,-.11,69.999,-8.7,-1.77,2.13,1.41,-11.6,1.15,-.6,-11.6,1.59]
hi=[-11.45,2.2,2.44,.11,70.001,-7.38,-.55,3.5,2.45,-9.38,3.24,1.54,-9.44,3.1]
if "--free-fov" in sys.argv: lo[4],hi[4]=53,90
def fit(arg,show=False,placed=False):
 x,z,theta,p,a,wall,start,arch,w,l,m,c,t,d=arg
 f=180/tan(a*pi/360)
 err=[]
 def P(key,X,Y,Z,xx,yy,weight=1):
  u=X-x;v=Z-z
  horizontal=u*cos(theta)+v*sin(theta)
  dist=u*sin(theta)-v*cos(theta)
  vertical=Y-1.62
  dep=dist*cos(p)+vertical*sin(p)
  h=320+horizontal*f/dep; j=180-(vertical*cos(p)-dist*sin(p))*f/dep
  err.extend([weight*(h-xx),weight*(j-yy)])
  if show:print(key, round(h,1),round(j,1),'error',round(np.hypot(h-xx,j-yy),2))
 P('corner',wall-.1,3.1,start+.1,94,78)
 P('chair rail',wall-.1,.99,start+.1,94,201)
 P('wall right',wall-.1,3.1,4.5,390,128)
 P('jamb-top-left',wall-.158,2.59,arch-w/2,291,123)
 P('jamb-top-right',wall-.158,2.59,arch+w/2,371,133)
 P('jamb-foot-left',wall-.158,0,arch-w/2,291,239)
 P('cabinet',wall-.85,.889,c-1.33,111,217,.5)
 P('cabinet-right',wall-.85,.889,c+1.27,263,206)
 P('tv',wall-.663,1.11,c+.453,228,198)
 P('painting',wall-.145,1.939,.087 if placed else c,210,154)
 P('lamp',wall-.55,1.38,-.94 if placed else c-.73,142,180)
 P('chandelier',l,2.591,m,392,20,.85)
 P('french left',t+d/2,2.32 if placed else 2.68,4.48,445,141,.8)
 P('french right',t-d/2,2.32 if placed else 2.68,4.48,603,116,.8)
 err.extend((np.array(arg)-init)*[3,4,50,20,1.3,8,6,3,5,5,5,4,6,5])
 err.extend([max(0,c+1.4-arch+w/2)*138,max(0,start+.22+1.3-c)*88,max(0,arch+w/2-4.25)*121])
 return err
print("rounded implemented camera and survey proxies")
fit([-12.97,-.02,1.998,-.038,70,-7.41,-1.77,2.82,2.13,-11.6,1.15,-.1,-10.34,2.3],True,True)
print("seed")
fit(init,True)
r=least_squares(fit,init,bounds=(lo,hi),loss='soft_l1',f_scale=12)
print('fit',list(map(lambda k:round(float(k),4),r.x)))
fit(r.x,True)
