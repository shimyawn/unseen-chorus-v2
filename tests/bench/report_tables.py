"""Markdown tables for the QA report from results.jsonl.analysis.json (written by analyse.py)."""
import json, sys
a=json.load(open(sys.argv[1]))
KO={'empty':'빈 방','one_center':'한 명, 가운데','one_offcenter':'한 명, 치우침','one_edge':'한 명, 띠 가장자리(반쯤 밖)','one_outside':'한 명, 띠 밖(화면 밖)','two_apart':'둘, 떨어져','two_close':'둘, 붙어서','group':'셋~다섯','passerby':'한 명 + 지나가는 사람','back':'뒷모습·옆모습','phone_qr':'QR 든 사람','phone_face_hidden':'폰으로 얼굴 가림(QR)','mask':'마스크','hat':'모자','child':'어린이(얼굴 낮음)','wheelchair':'앉은 사람(휠체어)','tall_cut':'아주 가까이·머리 위 잘림','posteronly':'포스터 얼굴만','phone_screen_face':'폰 화면 속 얼굴','behind_far':'한 명 + 멀리 뒤 사람들','sideways':'옆모습','hands_up':'손 든 사람','overlap':'둘, 겹침','upside_down':'거꾸로 달린 카메라','mirror_text':'벽 글자','sitting_floor':'바닥에 앉음','leaning_in':'기대어 들여다봄','partial_top':'얼굴 위 잘림','crowd_bg':'한 명 + 뒤의 무리'}
TAG={'close':'아주 가까이(얼굴 210~320px)','near':'가까이(140~210)','mid':'중간(90~140)','far':'멀리(60~90)','veryfar':'아주 멀리(34~60)','dim':'어두움','bright':'밝음·과노출','tint':'색온도','soft':'흐림','motionblur':'움직임 번짐','noise':'노이즈','vignette':'역광·비네팅','tilt':'기울기','realbg':'실제 실내 사진 배경','pillars':'흰 기둥','darkpanel':'검은 패널','windowgrid':'창틀 격자','posterface':'벽의 포스터 얼굴','qr':'QR 포함','edge':'띠 가장자리','rot180':'180° 회전'}
def table(d, names, title):
    print(f'\n| {title} | 기대 | 잡힘 | 감지율 | 오탐 장면/장면 |\n|---|---:|---:|---:|---:|')
    for k,v in sorted(d.items(), key=lambda kv: kv[0]):
        if k=='ALL' or (k not in names): continue
        rate = f'{v[1]/v[0]:.0%}' if v[0] else '—'
        print(f'| {names[k]} | {v[0]} | {v[1]} | {rate} | {v[2]}/{v[3]} |')
    v=d.get('ALL'); 
    if v: print(f'| **전체** | {v[0]} | {v[1]} | **{v[1]/max(1,v[0]):.1%}** | {v[2]}/{v[3]} |')
table(a['kinds'], KO, '상황'); table(a['tags'], TAG, '조건')
