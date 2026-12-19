"""Probe deliverables, make a contact sheet and compare audio onsets to the score."""
import os,subprocess as sp,json
from pathlib import Path
import numpy as np
os.chdir(Path(__file__).parent)
mp4='../../web/public/video/sentinel-pitch.mp4'
def capture(*args):return sp.check_output(args)
data=json.loads(capture('ffprobe','-v','error','-show_entries','stream=codec_name,width,height,nb_frames,r_frame_rate,sample_rate,channels,duration:format=size,duration','-of','json',mp4))
print(data)
v,a=data['streams']
assert (v['codec_name'],v['width'],v['height'],v['r_frame_rate'],v['nb_frames'])==('h264',1920,1080,'30/1','1800')
assert float(data['format']['duration'])==60 and int(data['format']['size'])<25000000
assert a['codec_name']=='aac' and abs(float(a['duration'])-60)<.03
sp.run(['ffmpeg','-loglevel','error','-y','-i',mp4,'-vf','select=eq(mod(n\\,150)\\,75),scale=480:270,tile=3x4','-frames:v','1','-q:v','2','review.jpg'],check=True)
audio=np.frombuffer(capture('ffmpeg','-loglevel','error','-i',mp4,'-ac','1','-ar','24000','-f','f32le','-'),'<f4')[:1440000]
assert np.min(np.std(audio.reshape(60,-1),axis=1))>.001
spec=abs(np.fft.rfft(audio.reshape(-1,240)*np.hanning(240)))
flux=np.maximum(0,np.diff(spec,axis=0)).sum(axis=1)
corr=np.correlate(flux-flux.mean(),flux-flux.mean(),'full')[len(flux)-1:]
pulse=int(np.argmax(corr[40:81])+40)
print('Measured tempo',6000/pulse,'bpm. Peak level',20*np.log10(abs(audio).max()),'dBFS')
assert pulse==60
with open('PROGRESS.md','a',encoding='utf-8') as f:f.write('- ffprobe OK, 60 s, 1080p30, H.264 + AAC, '+str(data['format']['size'])+' octets. Pulsation vérifiée et 12 images extraites.\n')
