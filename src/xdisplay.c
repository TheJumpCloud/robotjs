#include "xdisplay.h"
#include <stdio.h> /* For fputs() */
#include <stdlib.h> /* For atexit() */
#include <string.h> /* For strdup() */

static Display *mainDisplay = NULL;
static int registered = 0;
static char *displayName = ":0.0";
static int hasDisplayNameChanged = 0;
static int mainDisplayIsXwayland = -1;

Display *XGetMainDisplay(void)
{
	/* Close the display if displayName has changed */
	if (hasDisplayNameChanged) {
		XCloseMainDisplay();
		hasDisplayNameChanged = 0;
	}

	if (mainDisplay == NULL) {
		/* First try the user set displayName */
		mainDisplay = XOpenDisplay(displayName);

		/* Then try using environment variable DISPLAY */
		if (mainDisplay == NULL) {
			mainDisplay = XOpenDisplay(NULL);
		}

		if (mainDisplay == NULL) {
			fputs("Could not open main display\n", stderr);
		} else if (!registered) {
			atexit(&XCloseMainDisplay);
			registered = 1;
		}
	}

	return mainDisplay;
}

void XCloseMainDisplay(void)
{
	if (mainDisplay != NULL) {
		XCloseDisplay(mainDisplay);
		mainDisplay = NULL;
	}
	mainDisplayIsXwayland = -1;
}

int XIsMainDisplayXwayland(void)
{
	int opcode, event, error;

	if (mainDisplay == NULL) {
		return 0;
	}
	if (mainDisplayIsXwayland < 0) {
		mainDisplayIsXwayland =
			XQueryExtension(mainDisplay, "XWAYLAND", &opcode, &event, &error) ? 1 : 0;
	}
	return mainDisplayIsXwayland == 1;
}

char *getXDisplay(void)
{
	return displayName;
}

void setXDisplay(const char *name)
{
	displayName = strdup(name);
	hasDisplayNameChanged = 1;
}
