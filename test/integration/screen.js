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
var elements, target;

describe('Integration/Screen', () => {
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

	it('reads a pixel color', (done) => {
		const maxDelay = 1000
		jasmine.DEFAULT_TIMEOUT_INTERVAL = maxDelay + 1000
		const expected = 'c0ff33'
		const color_1 = elements.color_1;
		const sleepTime = robot.getPixelColor(color_1.x, color_1.y) === expected ? 0
			: maxDelay

		setTimeout(() => {
			const color = robot.getPixelColor(color_1.x, color_1.y);
			expect(color).toEqual(expected);
			done()
		}, sleepTime)
	});
});
