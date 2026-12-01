import type { SceneDef } from '../engine/sceneManager';
import { fadeOutLayer } from '../engine/sceneManager';

export function talkScene(id: string, title: string, View: SceneDef['View'], steps = 0, act: 1 | 2 = 1): SceneDef {
  return { id, title, View, steps, act, notes: '', enter() {}, exit: fadeOutLayer, onStep() {}, skipToEnd() {} };
}
