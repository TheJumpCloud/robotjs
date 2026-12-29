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
var spawnSync = require('child_process').spawnSync;
// For the X11 -> Xwayland integration case, set both display vars and run
// this suite with DISPLAY set to ROBOTJS_XWAYLAND_DISPLAY.
var x11Display = process.env.ROBOTJS_X11_DISPLAY;
var xwaylandDisplay = process.env.ROBOTJS_XWAYLAND_DISPLAY;

robot.setMouseDelay(100);

var target, elements, displayToRestore;

function xdpyinfo(display)
{
	return spawnSync('xdpyinfo', ['-display', display], { encoding: 'utf8' });
}

function displayOpens(display)
{
	return xdpyinfo(display).status === 0;
}

function displayIsXwayland(display)
{
	return /XWAYLAND/i.test(xdpyinfo(display).stdout || '');
}

describe('Integration/Mouse', () => {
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
		if (displayToRestore) {
			robot.setXDisplayName(displayToRestore);
			displayToRestore = null;
		}
		if (targetpractice) {
			targetpractice.stop();
		}
		target = null;
	});

	it('moves and clicks on Xwayland after switching from X11, then back', done => {
		if (os.platform() !== 'linux' || !x11Display || !xwaylandDisplay) {
			return pending('set ROBOTJS_X11_DISPLAY and ROBOTJS_XWAYLAND_DISPLAY');
		}
		if (process.env.DISPLAY !== xwaylandDisplay || x11Display === xwaylandDisplay) {
			return pending('DISPLAY must equal ROBOTJS_XWAYLAND_DISPLAY, and the two display names must differ');
		}
		if (!displayOpens(x11Display) || !displayOpens(xwaylandDisplay)) {
			return pending('xdpyinfo must be installed and both display names must be reachable');
		}
		if (displayIsXwayland(x11Display) || !displayIsXwayland(xwaylandDisplay)) {
			return pending('ROBOTJS_X11_DISPLAY must be native X11; ROBOTJS_XWAYLAND_DISPLAY must advertise XWAYLAND');
		}

		displayToRestore = robot.getXDisplayName();
		var button = elements.button_1;
		var textarea = elements.textarea_1;
		var clicks = 0;

		// Poison the Xwayland cache while connected to native X11 so a stale
		// cache would keep using XWarpPointer after the switch below.
		robot.setXDisplayName(x11Display);
		robot.moveMouse(button.x, button.y);

		target.on('click', event => {
			clicks += 1;
			expect(event.id).toEqual(clicks === 1 ? 'button_1' : 'textarea_1');
			if (clicks === 1) {
				robot.moveMouse(textarea.x, textarea.y);
				robot.mouseClick();
			} else {
				// setXDisplayName only records the name. The next call
				// reopens that display. Moving on X11 must not drag the
				// Xwayland pointer with it.
				var xwaylandX = textarea.x;
				var xwaylandY = textarea.y;
				robot.setXDisplayName(x11Display);
				robot.moveMouse(1, 1);
				var x11Pos = robot.getMousePos();
				expect(x11Pos.x).toEqual(1);
				expect(x11Pos.y).toEqual(1);
				robot.setXDisplayName(xwaylandDisplay);
				var still = robot.getMousePos();
				expect(still.x).toEqual(xwaylandX);
				expect(still.y).toEqual(xwaylandY);
				done();
			}
		});

		robot.setXDisplayName(xwaylandDisplay);
		robot.moveMouse(button.x, button.y);
		robot.mouseClick();
	});

	it('clicks', done => {
		// Alright we got a click event, did we click the button we wanted?
		target.once('click', function(e)
		{
			expect(e.id).toEqual('button_1');
			expect(e.type).toEqual('click');
			done();
		});

		// For this test we want a button.
		var button_1 = elements.button_1;
		// Click it!
		robot.moveMouse(button_1.x, button_1.y);
		robot.mouseClick();
	});

	it('scrolls vertically', done => {
		target.once('scroll', element => {
			/**
			 *  TODO: This is gross! The scroll distance is different for each OS. I want
			 *  to look into this further, but at least these numbers are consistent.
			 */
			var expectedScroll;
			switch(os.platform()) {
				case 'linux':
					expectedScroll = 180;
					break;
				case 'win32':
					expectedScroll = 8;
					break;
				default:
					expectedScroll = 10;
			}
			expect(element.id).toEqual('textarea_1');
			expect(element.scroll_y).toEqual(expectedScroll);
			done();
		});

		var textarea_1 = elements.textarea_1;
		robot.moveMouse(textarea_1.x, textarea_1.y);
		robot.mouseClick();
		robot.scrollMouse(0, -10);
	});

	it('scrolls horizontally', done => {
		target.once('scroll', element => {
			/**
			 *  TODO: This is gross! The scroll distance is different for each OS. I want
			 *  to look into this further, but at least these numbers are consistent.
			 */
			var expectedScroll;
			switch(os.platform()) {
				case 'linux':
					expectedScroll = 530;
					break;
				case 'win32':
					expectedScroll = 8;
					break;
				default:
					expectedScroll = 10;
			}
			expect(element.id).toEqual('textarea_1');
			expect(element.scroll_x).toEqual(expectedScroll);
			done();
		});

		var textarea_1 = elements.textarea_1;
		robot.moveMouse(textarea_1.x, textarea_1.y);
		robot.mouseClick();
		robot.scrollMouse(-10, 0);
	});
});
