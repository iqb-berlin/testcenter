import {
  AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild
} from '@angular/core';
import { groupBy, Subscription } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import {
  AlertComponent,
  CustomtextPipe,
  CustomtextService,
  MainDataService,
  PasswordChangeService
} from '@shared/shared.module';
import { BackendService } from '@app/backend.service';
import { AccessObject, AuthAccessType, AuthData } from '@app/app.interfaces';
import { FileService } from '@shared/services/file.service';
import { MessageService } from '@shared/services/message.service';
import { HeaderService } from '@shared/services/header.service';
import { SysCheckDataService } from '@app/sys-check/sys-check-data.service';
import { TestCardComponent } from '@app/app-root/starter/test-card.component';
import {
  MatAccordion,
  MatExpansionPanel,
  MatExpansionPanelHeader,
  MatExpansionPanelTitle
} from '@angular/material/expansion';
import { AsyncPipe, KeyValuePipe, NgForOf, NgTemplateOutlet } from '@angular/common';
import { MatButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { AssetService } from '@shared/services/asset.service';

@Component({
  selector: 'tc-starter',
  templateUrl: './starter.component.html',
  imports: [
    TestCardComponent,
    AlertComponent,
    MatAccordion,
    MatExpansionPanel,
    MatExpansionPanelHeader,
    MatExpansionPanelTitle,
    CustomtextPipe,
    AsyncPipe,
    NgTemplateOutlet,
    NgForOf,
    MatButton,
    RouterLink,
    MatIcon,
    KeyValuePipe
  ],
  styleUrls: ['./starter.component.scss']
})
export class StarterComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('bottomSentinel') sentinel!: ElementRef;
  claims: { [accessType in AuthAccessType]?: AccessObject[] } = {};
  workspaces: AccessObject[] = [];
  monitorBookletVisibility: 'visible' | 'collapsed' | 'hidden' = 'visible';
  private getMonitorDataSubscription: Subscription | null = null;
  private getBookletDataSubscription: Subscription | null = null;
  private getWorkspaceDataSubscription: Subscription | null = null;
  problemText: string = '';
  isSuperAdmin = false;
  availableBooklets?: { name: string; id:string; mode: 'start' | 'continue' | 'view' | 'locked', claim: AccessObject }[] = [];
  showScrollButton = false;
  protected companionImageSrc?: string;
  isLoadingClaims = true;
  searchQuery = '';
  private loginMode: AuthData['loginMode'];

  get showBooklets(): boolean {
    return !this.claims.testGroupMonitor || this.monitorBookletVisibility !== 'hidden';
  }

  get showSearch(): boolean {
    if (this.loginMode === 'run-hot-restart' || this.loginMode === 'run-hot-return') {
      return false;
    }

    return !!(this.workspaces.length || this.claims.studyMonitor?.length ||
      this.claims.testGroupMonitor?.length || this.claims.attachmentManager?.length ||
      this.claims.sysCheck?.length || (this.showBooklets && this.availableBooklets?.length));
  }

  filterEntries<T extends AccessObject | { claim: AccessObject }>(
    entries: T[] | undefined,
    detail?: 'subLabel' | 'description'
  ): T[] {
    const query = this.searchQuery.trim().toLowerCase();
    if (!entries || !query) return entries ?? [];

    return entries.filter(entry => {
      const { label, flags, description } = 'claim' in entry ? entry.claim : entry;
      const extraText = detail === 'subLabel' ? flags.subLabel : description;
      return label.toLowerCase().includes(query) ||
        (!!detail && (extraText ?? '').toLowerCase().includes(query));
    });
  }

  constructor(private router: Router, private bs: BackendService, public cts: CustomtextService,
              public mds: MainDataService, public ds: SysCheckDataService,
              public pcs: PasswordChangeService, public assetService: AssetService,
              private headerService: HeaderService, private ms: MessageService) { }

  ngOnInit(): void {
    this.assetService.assetSlots$.subscribe(() => {
      this.companionImageSrc = this.assetService.getAssetSrc('starterCompanion');
    });
    this.ds.networkReports = [];
    this.bs.getSessionData().subscribe(authData => {
      if (!authData || !authData.token) {
        this.mds.logOut();
        return;
      }
      this.claims = authData.claims;
      this.loginMode = authData.loginMode;
      this.isLoadingClaims = false;
      this.mds.setAuthData(authData);

      if (
        'attachmentManager' in this.claims ||
        'workspaceMonitor' in this.claims ||
        'testGroupMonitor' in this.claims
      ) {
        this.mds.appSubTitle$.next(this.cts.getCustomText('gm_headline'));
        this.monitorBookletVisibility =
          authData.viewSettings.monitorBookletVisibility || 'visible';
      } else if ('workspaceAdmin' in this.claims || 'superAdmin' in this.claims) {
        this.mds.appSubTitle$.next('Verwaltung: Bitte Arbeitsbereich wählen');
        if (this.getWorkspaceDataSubscription !== null) {
          this.getWorkspaceDataSubscription.unsubscribe();
        }
        this.workspaces = authData.claims.workspaceAdmin ?? [];
        this.isSuperAdmin = typeof authData.claims.superAdmin !== 'undefined';

        if (authData.pwSetByAdmin && !this.isSuperAdmin) {
          this.ms.showConfirmDialog({
            title: 'Ihr Kennwort wurde vom Administrator zurückgesetzt',
            content: 'Sie müssen im nächsten Schritt ein neues Kennwort vergeben.'
          }).subscribe((result: boolean) => {
            if (!result) {
              this.mds.logOut();
              return;
            }
            const userID = this.mds.getAuthData()?.id;
            const username = this.mds.getAuthData()?.displayName;
            if (userID === undefined || username === undefined) throw new Error('Error getting user ID');
            this.pcs.showPasswordChangeDialog({ id: userID, name: username }, true)
              .subscribe((pwChangeResult: boolean) => {
                const messageText = pwChangeResult ?
                  'Kennwort erfolgreich geändert. Sie werden abgemeldet.' :
                  'Fehler beim Ändern des Kennworts. Sie werden abgemeldet.';
                this.ms.showSnackbar(messageText)
                  .subscribe(() => this.mds.logOut());
              });
          });
        }
      } else if ('test' in this.claims) {
        this.mds.appSubTitle$.next(this.cts.getCustomText('login_subtitle'))
      }
      this.availableBooklets = this.claims.test?.map((test: AccessObject) => ({
        name: test.label,
        id: test.id,
        mode: (test.flags.locked ? 'locked' :
          (test.flags.running ? 'continue' : (this.claims.testGroupMonitor ? 'view' : 'start'))),
        claim: test
      }));
    });
    this.headerService.title = 'Übersicht';
    this.headerService.showAccountPanel = true;
  }

  ngAfterViewInit() {
    const observer = new IntersectionObserver(([entry]) => {
      // show button when sentinel is NOT visible
      this.showScrollButton = !entry.isIntersecting;
    });
    observer.observe(this.sentinel.nativeElement);
  }

  startTest(test: AccessObject): void {
    this.bs.startTest(test.id).subscribe(testId => {
      if ('workspaceMonitor' in test || 'testGroupMonitor' in test || 'attachmentManager' in test) {
        const errCode = testId as number;
        if (errCode === 423) {
          this.problemText = 'Dieser Test ist gesperrt';
        } else {
          this.problemText = `Problem beim Start (${errCode})`;
        }
      } else if ('test' in test) {
        this.reloadTestList();
      } else {
        void this.router.navigate(['/t', testId]);
      }
    });
  }

  changePassword(): void {
    const userID = this.mds.getAuthData()?.id;
    const username = this.mds.getAuthData()?.displayName;
    if (userID === undefined || username === undefined) throw new Error('Error getting user ID');
    this.pcs.showPasswordChangeDialog({ id: userID, name: username }, true)
      .subscribe(result => {
        if (result) {
          this.ms.showSnackbar('Kennwort erfolgreich geändert. Sie werden abgemeldet.')
            .subscribe(() => this.mds.logOut());
        }
      });
  }

  buttonGotoStudyMonitor(accessObject: AccessObject): void {
    void this.router.navigateByUrl(`/sm/${accessObject.id.toString()}`);
  }

  buttonGotoMonitor(accessObject: AccessObject): void {
    let url = `/gm/${accessObject.id.toString()}`;
    if (accessObject.flags.profile) url += `/${accessObject.flags.profile}`;
    void this.router.navigateByUrl(url);
  }

  buttonGotoAttachmentManager(accessObject: AccessObject) {
    void this.router.navigateByUrl(`/am/${accessObject.id.toString()}`);
  }

  private reloadTestList(): void {
    this.mds.appSubTitle$.next('Testauswahl');
    this.bs.getSessionData().subscribe(authData => {
      if (!authData || !authData.token) {
        this.mds.logOut();
      }
      this.mds.setAuthData(authData);
    });
  }

  buttonGotoWorkspaceAdmin(ws: AccessObject): void {
    void this.router.navigateByUrl(`/admin/${ws.id.toString()}/files`);
  }

  downloadReview() {
    this.bs.downloadReviews()
      .subscribe(response => {
        if (response.status === 204 || !response.body) {
          this.ms.showSnackbar('Keine Kommentare verfügbar.');
        } else {
          FileService.saveBlobToFile(response.body, 'testcenter-reviews.csv');
        }
      }
      );
  }

  // static not possible because it is used in the template
  // eslint-disable-next-line class-methods-use-this
  scrollDown(): void {
    const scrollableContainer = document.querySelector('tc-starter')?.parentElement;
    if (!scrollableContainer) return;
    scrollableContainer.scrollBy({
      top: 300,
      behavior: 'smooth'
    });
  }

  ngOnDestroy(): void {
    this.headerService.reset();
    if (this.getMonitorDataSubscription !== null) {
      this.getMonitorDataSubscription.unsubscribe();
    }

    if (this.getBookletDataSubscription !== null) {
      this.getBookletDataSubscription.unsubscribe();
    }

    if (this.getWorkspaceDataSubscription !== null) {
      this.getWorkspaceDataSubscription.unsubscribe();
    }
  }

  protected readonly groupBy = groupBy;
}
