/* jshint esversion: 6 */
var robot = require('../..');
var targetpractice = null;
try {
	targetpractice = require('targetpractice/index.js');
} catch (err) {
	if (err.code !== 'MODULE_NOT_FOUND') {
		throw err;
	}
}
var os = require('os');

robot.setMouseDelay(100);

var target, elements;

describe('Integration/Keyboard', () => {
	beforeEach(done => {
		if (!targetpractice) {
			pending('npm install --no-save targetpractice@0.0.7');
			return;
		}
		target = targetpractice.start();
		target.once('elements', message => {
			elements = message;
			done();
		});
	});

	afterEach(() => {
		if (targetpractice) {
			targetpractice.stop();
		}
		target = null;
	});

	it('types', done => {
		const stringToType = 'hello world';
		// Currently Target Practice waits for the "user" to finish typing before sending the event.
		target.once('type', element => {
			expect(element.id).toEqual('input_1');
			expect(element.text).toEqual(stringToType);
			done();
		});

		const input_1 = elements.input_1;
		robot.moveMouse(input_1.x, input_1.y);
		robot.mouseClick();
		robot.typeString(stringToType);
	});
});
