/* eslint-disable max-classes-per-file */

import UAParser from 'ua-parser-js';
import { MaxTimerEvent } from '../interfaces/test-controller.interfaces';

export class EnvironmentData {
  browserVersion = '';
  browserName = '';

  osName = '';
  device = '';

  screenSizeWidth = 0;
  screenSizeHeight = 0;
  loadTime: number = 0;

  constructor() {
    const UserAgentParser = new UAParser();

    this.browserVersion = UserAgentParser.getBrowser().version ?? '--';
    this.browserName = UserAgentParser.getBrowser().name ?? '--';
    this.osName = `${UserAgentParser.getOS().name} ${UserAgentParser.getOS().version}`;
    this.device = Object.values(UserAgentParser.getDevice())
      .filter(elem => elem)
      .join(' ');

    this.screenSizeHeight = window.screen.height;
    this.screenSizeWidth = window.screen.width;
  }
}

export class TimerData {
  timeLeftSeconds: number; // whole seconds
  id: string;
  type: MaxTimerEvent;

  get timeLeftString(): string {
    const minutes = Math.floor(this.timeLeftSeconds / 60);
    const seconds = this.timeLeftSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  get timeLeftMinString(): string {
    return `${Math.round(this.timeLeftSeconds / 60).toString()} min`;
  }

  constructor(timeLeftSeconds: number, timerId: string, type: MaxTimerEvent) {
    this.timeLeftSeconds = timeLeftSeconds;
    this.id = timerId;
    this.type = type;
  }
}
