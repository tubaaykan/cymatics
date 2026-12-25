import {decorate} from './effects.js';
import {renderPlate} from './plate-art.js';
import {renderStudio} from './studio-art.js';
import {renderRelief} from './relief.js';

export function paint(canvas,data,state,time,whole){
 const render={studio:renderStudio,plate:renderPlate,relief:renderRelief}[state.engine];
 const geometry=render(canvas,data,state,time,whole);
 decorate(canvas,state,geometry,whole?0:time);
}
