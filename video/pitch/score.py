"""Closed Circuit. 100 quarter notes, 100 bpm. Run from this directory."""
import numpy as np, wave, json
from scipy.signal import butter,sosfilt
sr=48000
beat=.6
bus=np.zeros((sr*60,2))
rng=np.random.default_rng(411)
tau=2*np.pi
def time(sec):return np.arange(int(sr*sec))/sr
def hz(m):return 440*2**((m-69)/12)
def env(t,atk,release):
    return np.minimum(t/atk,1)*np.minimum((t[-1]-t)/release,1)
def mix(b,a,p=0):
    i=round(b*beat*sr)
    n=min(len(a),len(bus)-i)
    if n>0:bus[i:i+n]+=a[:n,None]*np.sqrt([1-p,1+p])
def pluck(b,m,v,p):
    t=time(1.7)
    a=tau*hz(m)*t
    tone=(np.sin(a+.83*np.sin(2*a)*np.exp(-12*t))+.22*np.sin(2.003*a)+.11*np.sin(3*a))*env(t,.006,.2)*np.exp(-4.9*t)
    mix(b,tone*v,p)
    mix(b+.75,tone*v*.245,-p)
    mix(b+1.5,tone*v*.088,p)
def noise(t,f):
    return sosfilt(butter(2,f,fs=sr,btype='high',output='sos'),rng.normal(size=t.size))
def drum(b,v):
    t=time(.49)
    mix(b,v*env(t,.002,.1)*np.exp(-10*t)*np.sin(tau*(51*t+2.01*(1-np.exp(-43*t)))))
def bed(start,dur,root,chord):
    t=time(dur*beat+.51)
    for i,m in enumerate(chord):
        for d in [-1,1]:
            a=tau*hz(m)*(1+.0018*d)*t
            layer=(np.sin(a)+.21*np.sin(2*a)+.084*np.sin(3*a))*(.84+.16*np.sin(4*t+i))
            mix(start,layer*.043*env(t,.42,.55),.58*d)
    for n in range(dur):
        b=start+n
        if b in [41,74] or b>=92:continue
        t=time(.57)
        f=tau*t*hz(root)
        mix(b,(np.sin(f)+.26*np.sin(2*f))*.185*env(t,.045,.12)*np.exp(-2*t))
        if b>=6:drum(b,.34 if b<17 else .4)
        if b>=17:
            t=time(.12)
            mix(b+.5,noise(t,8000)*.05*np.exp(-38*t)*env(t,.004,.03),.36)
            if n%2==1:
                t=time(.19)
                mix(b,noise(t,1800)*.058*np.exp(-20*t)*env(t,.005,.04),-.2)
        if b>=42 or b<10 or b%2==0:
            pluck(b,chord[(n*3)%4]+12,.09 if n%2==0 else .058,-.26)
        if 17<=b<88:
            pluck(b+.5,chord[(n+1)%4]+12,.056,.38)
            if 63<=b<74 or 32<=b<41:pluck(b+.75,chord[2]+12,.036,-.48)
D=(38,[50,57,64,65]);B=(34,[53,57,62,65]);F=(29,[53,60,64,69]);C=(36,[48,55,62,64]);G=(31,[50,55,58,65])
starts=[0,6,10,14,17,21,24,28,32,37,42,45,50,54,59,63,68,72,75,79,83,87,92,96,100]
for i,ch in enumerate([D,B,F,C,D,B,G,D,B,C,F,C,D,B,F,C,G,C,B,F,C,B,F,F]):
    bed(starts[i],starts[i+1]-starts[i],*ch)
for b in (6,10,17,24,32,42,54,63,68,75,79,92):
    t=time(.60)
    mix(b-1,noise(t,3000)*.033*(t/.6)**3*env(t,.05,.05),-.35)
    t=time(1.5)
    mix(b,noise(t,5000)*.046*np.exp(-4*t)*env(t,.015,.25),.35)
for b,m in [(42,81),(43,79),(44,76),(45,72),(75,77),(76,81),(77,84),(79,81),(92,72),(93,79),(94,81),(95,84)]:
    pluck(b,m,.11,.08)
# Button press and release on the invoice, then the short staff reprise.
for b,f in [(65.5,1240),(65.62,930)]:
    t=time(.06)
    mix(b,(np.sin(tau*f*t)+.39*noise(t,2200))*.095*env(t,.0009,.025)*np.exp(-120*t),.31)
for b,m in [(88,77),(89,81),(90,84)]:
    pluck(b,m,.078,-.16)
for b in (41,74):
    i=int(b*beat*sr)
    bus[i:i+28800]*=np.interp(np.arange(28800),[0,9500,26400,28799],[1,.08,.08,.8])[:,None]
bus[-105600:]*=np.linspace(1,0,105600)[:,None]
bus=np.tanh(bus*1.14)*.76
with wave.open('score.wav','wb') as f:
    f.setparams((2,2,sr,0,'NONE',''))
    f.writeframes((bus*32767).astype('<i2').tobytes())
json.dump({'bpm':100,'fps':30,'beats':[i*18 for i in range(100)],'chords':[i*18 for i in starts[:-1]]},open('beats.json','w'))
print('peak dB',20*np.log10(abs(bus).max()))
