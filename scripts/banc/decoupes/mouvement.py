from chemins import *
import sys; 
from marionnettes import *
from PIL import Image
O=TRAVAIL+'out/'
class MA(Marionnettes):
    def __init__(s,ech=2): super().__init__(ech,O)
    def jpg(s,nom,cas,moments=(.3,),**k):
        F=s.planche(nom,cas,moments,**k); I=[Image.open(f).convert('RGB') for f in F]; N=Image.new('RGB',(max(i.width for i in I),sum(i.height+8 for i in I)),(90,90,100)); y=0
        for i in I: N.paste(i,(0,y)); y+=i.height+8
        N.save(O+nom+'.jpg',quality=90); print(nom,N.size)
