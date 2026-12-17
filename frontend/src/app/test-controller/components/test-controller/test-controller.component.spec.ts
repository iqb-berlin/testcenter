import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule } from '@angular/material/dialog';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject, Subject } from 'rxjs';
import { ActivatedRoute, Params } from '@angular/router';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CommonModule } from '@angular/common';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatIconTestingModule } from '@angular/material/icon/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Component } from '@angular/core';
import {
  CustomtextService, ConnectionStatus, MainDataService, BookletConfig, TestMode
} from '../../../shared/shared.module';
import { BackendService } from '../../services/backend.service';
import { CommandService } from '../../services/command.service';
import { TestControllerComponent } from './test-controller.component';
import {
  Command, MaxTimerEvent, NavigationState, TestControllerState, TestData, Testlet, UnitNavigationTarget,
  WindowFocusState
} from '../../interfaces/test-controller.interfaces';
import { TestControllerService } from '../../services/test-controller.service';
import { AppError } from '../../../app.interfaces';
import { AppErrorHandler } from '../../../app.error-handler';
import { TimerData } from '../../classes/test-controller.classes';
import { MatMenu, MatMenuTrigger } from '@angular/material/menu';
import { NavigationComponent } from '../navigation/navigation.component';
import { WidgetRuntimeService } from '../../services/widget-runtime.service';
import { ToolbarWidgetService } from '../../services/toolbar-widget.service';

const testData$ = new Subject<boolean | TestData>();
const command$ = new Subject<Command>();
const connectionStatus$ = new Subject<ConnectionStatus>();
const appWindowHasFocus$ = new Subject<WindowFocusState>();
const fatalError$ = new Subject<AppError>();
const state$ = new BehaviorSubject<TestControllerState>('ERROR');
const unitContentReady$ = new BehaviorSubject<boolean>(true);
const maxTimeTimer$ = new Subject<TimerData>();
const routeParams$ = new Subject<Params>();
const currentUnitSequenceId$ = new Subject<number>();

@Component({
  template: '',
  selector: 'tc-unit-menu',
  standalone: false
})
class MockUnitMenuComponent {
  // @Input() menu: Array<UnitNaviButtonData | string> = [];
}

const MockBackendService = {
  getTestData: () => testData$
};

const MockCommandService = {
  command$,
  connectionStatus$
};

const MockMainDataService = {
  progressVisualEnabled: false,
  appWindowHasFocus$,
  getAuthData: () => ({
    displayName: 'testAccountName'
  })
};

const MockTestControllerService = {
  state$,
  unitContentReady$,
  maxTimeTimer$,
  currentUnitSequenceId$,
  testMode: new TestMode(),
  bookletConfig: new BookletConfig(),
  setUnitNavigationRequest: () => {},
  resetDataStore: () => {}
};

const MockAppErrorHandler = {
  fatalError$
};

const MockActivatedRoute = {
  params: routeParams$
};

describe('TestControllerComponent', () => {
  let component: TestControllerComponent;
  let fixture: ComponentFixture<TestControllerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [
        TestControllerComponent,
        MockUnitMenuComponent
      ],
      imports: [CommonModule,
        MatIconModule,
        MatDialogModule,
        MatMenu,
        MatMenuTrigger,
        MatSidenavModule,
        RouterTestingModule.withRoutes([{ path: 'yourpath', redirectTo: '' }]),
        NoopAnimationsModule,
        MatIconTestingModule,
        NavigationComponent
      ],
      providers: [
        CustomtextService,
        MatSnackBar,
        { provide: TestControllerService, useValue: MockTestControllerService },
        { provide: BackendService, useValue: MockBackendService },
        { provide: CommandService, useValue: MockCommandService },
        { provide: MainDataService, useValue: MockMainDataService },
        { provide: ActivatedRoute, useValue: MockActivatedRoute },
        { provide: AppErrorHandler, useValue: MockAppErrorHandler },
        { provide: 'IS_PRODUCTION_MODE', useValue: false },
        provideHttpClient(withInterceptorsFromDi())
      ]
    })
      // the component provides the widget services itself
      .overrideComponent(TestControllerComponent, {
        set: {
          providers: [
            { provide: WidgetRuntimeService, useValue: {} },
            {
              provide: ToolbarWidgetService,
              useValue: { widgets: new BehaviorSubject([]), open: () => {}, calculatorPeek: () => undefined }
            }
          ]
        }
      })
      .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(TestControllerComponent);
    fixture.detectChanges();
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('handleTimer', () => {
    // u1 sits in a testlet without time limit, nested in the testlet which defines the limit
    const timedTestlet = { id: 'timed' } as Testlet;
    const nestedTestlet = { id: 'nested' } as Testlet;
    let tcs: jasmine.SpyObj<TestControllerService>;
    let targets: NavigationState['targets'];

    beforeEach(() => {
      tcs = jasmine.createSpyObj<TestControllerService>('TestControllerService', [
        'updateSingleLock', 'saveTimeLeft', 'shouldShowConfirmationUI', 'setUnitNavigationRequest', 'getNavigationState'
      ]);
      tcs.getNavigationState.and.callFake(() => ({ directions: { forward: 'no', backward: 'no' }, targets }));
      targets = {
        next: 3, previous: 1, first: 1, last: 3, end: null
      };
      tcs.testMode = new TestMode('run-hot-restart');
      tcs.testlets = { timed: timedTestlet, nested: nestedTestlet };
      tcs.timeLeftSeconds = { timed: 1 };
      Object.defineProperty(tcs, 'currentUnit', { value: { parent: nestedTestlet } });
      tcs.shouldShowConfirmationUI.and.returnValue(false);
      tcs.setUnitNavigationRequest.and.resolveTo(true);
      component.tcs = tcs;
    });

    [MaxTimerEvent.ENDED, MaxTimerEvent.CANCELLED].forEach(event => {
      it(`locks the testlet which defines the time limit when the timer is ${event}`, async () => {
        // eslint-disable-next-line @typescript-eslint/dot-notation -- handleTimer is private
        await component['handleTimer'](new TimerData(0, 'timed', event));

        expect(tcs.updateSingleLock).toHaveBeenCalledOnceWith(timedTestlet, 'time', true);
        expect(tcs.timeLeftSeconds).toEqual({ timed: 0 });
      });
    });

    const timeIsOverCases: { situation: string; next: number | null; previous: number | null; expected: string }[] = [
      {
        situation: 'a later unit is accessible', next: 3, previous: 1, expected: UnitNavigationTarget.NEXT
      },
      {
        situation: 'only an earlier unit is accessible',
        next: null,
        previous: 1,
        expected: UnitNavigationTarget.PREVIOUS
      },
      {
        situation: 'no unit is accessible', next: null, previous: null, expected: UnitNavigationTarget.END
      }
    ];
    timeIsOverCases.forEach(({
      situation, next, previous, expected
    }) => {
      it(`goes to ${expected} after the time is over when ${situation}`, async () => {
        targets = { ...targets, next, previous };

        // eslint-disable-next-line @typescript-eslint/dot-notation -- handleTimer is private
        await component['handleTimer'](new TimerData(0, 'timed', MaxTimerEvent.ENDED));

        expect(tcs.setUnitNavigationRequest).toHaveBeenCalledOnceWith(expected, true);
      });
    });
  });
});
