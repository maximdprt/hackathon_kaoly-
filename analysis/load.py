import pandas as pd, numpy as np, re, json
D='C:/Users/dupra/OneDrive/Desktop/hackathon/kaoly-hackathon-2026/data/'
def frnum(s):
    if pd.isna(s): return np.nan
    s=str(s).replace('\u202f','').replace('\xa0','').replace(' ','').replace(',','.')
    try: return float(s)
    except: return np.nan
def frdate(s):
    if pd.isna(s) or str(s).strip()=='' : return pd.NaT
    s=str(s).strip()
    for f in ('%d/%m/%Y %H:%M','%d/%m/%y %H:%M','%d/%m/%Y','%d/%m/%y','%Y-%m-%d','%Y-%m-%d %H:%M'):
        try: return pd.to_datetime(s,format=f)
        except: pass
    return pd.NaT
def rd(p,**k): return pd.read_csv(D+p,dtype=str,**k)
def rl(p): return pd.read_csv(D+p,sep=';',encoding='utf-8-sig',dtype=str)
