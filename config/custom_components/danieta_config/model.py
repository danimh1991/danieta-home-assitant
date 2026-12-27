"""Pure calibration calculations and document validation."""
from copy import deepcopy
import math
import re

RAW_EXTRACTOR = 'cover.bano_pasillo_extractor_bano_cortina'
EXTRACTOR = 'cover.extractor_bano'
DEFAULT = {'revision': 0, 'covers': [{'id': 'extractor_bano', 'name': 'Extractor baño', 'source': RAW_EXTRACTOR, 'closed': 25, 'opened': 52, 'invert': True}]}
ID = re.compile(r'^[a-z0-9_]{1,60}$')
ENTITY = re.compile(r'^cover\.[a-z0-9_]+$')


def number(value, low=0, high=100):
    if type(value) not in (int, float) or not math.isfinite(value) or not low <= value <= high:
        raise ValueError(f'Valor numérico fuera de límites ({low}–{high})')
    return value


def round_position(value):
    return int(math.floor(value + 0.5))


def raw_position(cfg, percent):
    p = cfg['closed'] + (cfg['opened'] - cfg['closed']) * number(percent) / 100
    physical = round_position(p)
    return 100 - physical if cfg['invert'] else physical


def read_position(cfg, raw):
    raw = number(raw)
    physical = 100 - raw if cfg['invert'] else raw
    actual = (physical - cfg['closed']) * 100 / (cfg['opened'] - cfg['closed'])
    return {'physical_position': physical, 'raw_position': raw,
            'unclamped_position': round(actual, 2),
            'position': round_position(max(0, min(100, actual))),
            'out_of_range': actual < 0 or actual > 100}


def validate(data):
    if not isinstance(data, dict) or not isinstance(data.get('covers'), list) or not 1 <= len(data['covers']) <= 40:
        raise ValueError('Se requiere entre 1 y 40 calibraciones')
    covers, ids, sources = [], set(), set()
    for c in data['covers']:
        if not isinstance(c, dict): raise ValueError('Calibración inválida')
        cid, name, source = c.get('id'), c.get('name'), c.get('source')
        if not isinstance(cid, str) or not ID.fullmatch(cid) or cid in ids: raise ValueError('ID inválido o duplicado')
        if not isinstance(name, str) or not name.strip() or len(name.strip()) > 80: raise ValueError('Nombre obligatorio (máximo 80 caracteres)')
        if not isinstance(source, str) or not ENTITY.fullmatch(source) or source in sources: raise ValueError('Selecciona una entidad física diferente para cada calibración')
        closed, opened = number(c.get('closed')), number(c.get('opened'))
        if closed != int(closed) or opened != int(opened) or closed == opened: raise ValueError('Los límites deben ser enteros distintos')
        if type(c.get('invert')) is not bool: raise ValueError('Inversión inválida')
        covers.append({'id':cid,'name':name.strip(),'source':source,'closed':int(closed),'opened':int(opened),'invert':c['invert']})
        ids.add(cid); sources.add(source)
    if 'extractor_bano' not in ids: raise ValueError('El extractor instalado no se puede eliminar de esta versión')
    if sources & {f'cover.{cid}' for cid in ids}: raise ValueError('No se puede calibrar otra entidad calibrada')
    revision = data.get('revision',0)
    if type(revision) is not int or revision < 0: raise ValueError('Revisión inválida')
    return {'revision': revision, 'covers': covers}
