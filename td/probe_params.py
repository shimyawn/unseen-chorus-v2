# CLOSER — list the parameter names this TouchDesigner build really has, for the operators build_closer_td.py uses.
# Textport: exec(open('/Users/simhayeon/Downloads/CLOSER/01_code_version-new/td/probe_params.py', encoding='utf-8').read())
# Writes td/probe_out.json (not committed). Makes its operators in a temporary base and removes it again.
import json, os
_here = '/Users/simhayeon/Downloads/CLOSER/01_code_version-new/td'
_out = {'app': {'version': app.version, 'build': app.build, 'samplesFolder': app.samplesFolder, 'installFolder': app.installFolder}, 'ops': {}, 'errors': []}
_tmp = op('/project1').create(baseCOMP, '_closer_probe')
for _n in ['webrenderTOP', 'switchTOP', 'levelTOP', 'cornerpinTOP', 'nullTOP', 'audiowebrenderCHOP', 'audiodeviceoutCHOP', 'windowCOMP', 'parameterexecuteDAT', 'containerCOMP']:
    try:
        _o = _tmp.create(eval(_n), _n)
        _out['ops'][_n] = {p.name: [p.style, (p.menuNames if p.isMenu else None), str(p.default)] for p in _o.pars()}
    except Exception as e:
        _out['errors'].append(f'{_n}: {e}')
_st = []
try:
    for _d, _, _fs in os.walk(app.samplesFolder):
        for _f in _fs:
            if _f.lower().endswith('.tox') and ('stoner' in _f.lower() or 'kantan' in _f.lower() or 'cornerpin' in _f.lower()): _st.append(os.path.join(_d, _f))
except Exception as e:
    _out['errors'].append(f'walk: {e}')
_out['tox'] = _st
_out['project1'] = [c.name + ':' + c.OPType for c in op('/project1').children]
_out['monitors'] = [[m.index, m.width, m.height, m.left, m.bottom, m.isPrimary] for m in monitors]
_tmp.destroy()
open(_here + '/probe_out.json', 'w').write(json.dumps(_out, indent=1))
print('probe written:', _here + '/probe_out.json', _out['errors'])
