<?php
/** @noinspection PhpUnhandledExceptionInspection */
declare(strict_types=1);
// TODO unit test

class WorkspaceInitializer {
  const sampleDataPaths = [
    "default" => [
      "sampledata/Booklet.xml" => "Booklet/SAMPLE_BOOKLET.XML",
      "sampledata/Booklet2.xml" => "Booklet/SAMPLE_BOOKLET2.XML",
      "sampledata/Booklet3.xml" => "Booklet/SAMPLE_BOOKLET3.XML",
      "sampledata/Testtakers.xml" => "Testtakers/SAMPLE_TESTTAKERS.XML",
      "sampledata/SysCheck.xml" => "SysCheck/SAMPLE_SYSCHECK.XML",
      "sampledata/Unit.xml" => "Unit/SAMPLE_UNIT.XML",
      "sampledata/SAMPLE_UNITCONTENTS.HTM" => "Resource/SAMPLE_UNITCONTENTS.HTM",
      "sampledata/Unit2.xml" => "Unit/SAMPLE_UNIT2.XML",
      "sampledata/SysCheck-Report.json" => "SysCheck/reports/SAMPLE_SYSCHECK-REPORT.JSON",
      "sampledata/sample_resource_package.itcr.zip" => "Resource/sample_resource_package.itcr.zip",
      "sampledata/verona-player-simple-6.0.html" => "Resource/verona-player-simple-6.0.html",
      "sampledata/coding-scheme.vocs.json" => "Resource/coding-scheme.vocs.json",
    ],
    "system-test" => [
      "sampledata/system-test/test-controller/CY_Bklt_TC-1a.xml" => "Booklet/CY_Bklt_TC-1a.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-1b.xml" => "Booklet/CY_Bklt_TC-1b.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-1c.xml" => "Booklet/CY_Bklt_TC-1c.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-1d.xml" => "Booklet/CY_Bklt_TC-1d.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-1e.xml" => "Booklet/CY_Bklt_TC-1e.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-1f.xml" => "Booklet/CY_Bklt_TC-1f.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-2a.xml" => "Booklet/CY_Bklt_TC-2a.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-2b.xml" => "Booklet/CY_Bklt_TC-2b.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-2c.xml" => "Booklet/CY_Bklt_TC-2c.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-2d.xml" => "Booklet/CY_Bklt_TC-2d.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-3.xml" => "Booklet/CY_Bklt_TC-3.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-4.xml" => "Booklet/CY_Bklt_TC-4.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-5.xml" => "Booklet/CY_Bklt_TC-5.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-6.xml" => "Booklet/CY_Bklt_TC-6.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-7.xml" => "Booklet/CY_Bklt_TC-7.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-8.xml" => "Booklet/CY_Bklt_TC-8.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-9.xml" => "Booklet/CY_Bklt_TC-9.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-10.xml" => "Booklet/CY_Bklt_TC-10.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-11a.xml" => "Booklet/CY_Bklt_TC-11a.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-11b.xml" => "Booklet/CY_Bklt_TC-11b.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-12.xml" => "Booklet/CY_Bklt_TC-12.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-13.xml" => "Booklet/CY_Bklt_TC-13.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-14.xml" => "Booklet/CY_Bklt_TC-14.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-15.xml" => "Booklet/CY_Bklt_TC-15.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-16.xml" => "Booklet/CY_Bklt_TC-16.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-17a.xml" => "Booklet/CY_Bklt_TC-17a.xml",
      "sampledata/system-test/test-controller/CY_Bklt_TC-17b.xml" => "Booklet/CY_Bklt_TC-17b.xml",
      "sampledata/system-test/session-management/CY_Bklt_SM-1.xml" => "Booklet/CY_Bklt_SM-1.xml",
      "sampledata/system-test/session-management/CY_Bklt_SM-2.xml" => "Booklet/CY_Bklt_SM-2.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_1.xml" => "Booklet/CY_Bklt_BkltConfig_1.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_2.xml" => "Booklet/CY_Bklt_BkltConfig_2.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_3.xml" => "Booklet/CY_Bklt_BkltConfig_3.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_4.xml" => "Booklet/CY_Bklt_BkltConfig_4.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_5.xml" => "Booklet/CY_Bklt_BkltConfig_5.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_6.xml" => "Booklet/CY_Bklt_BkltConfig_6.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_7.xml" => "Booklet/CY_Bklt_BkltConfig_7.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_8.xml" => "Booklet/CY_Bklt_BkltConfig_8.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_9.xml" => "Booklet/CY_Bklt_BkltConfig_9.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_10.xml" => "Booklet/CY_Bklt_BkltConfig_10.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_11.xml" => "Booklet/CY_Bklt_BkltConfig_11.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_12.xml" => "Booklet/CY_Bklt_BkltConfig_12.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_13.xml" => "Booklet/CY_Bklt_BkltConfig_13.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_14.xml" => "Booklet/CY_Bklt_BkltConfig_14.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_15.xml" => "Booklet/CY_Bklt_BkltConfig_15.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_16.xml" => "Booklet/CY_Bklt_BkltConfig_16.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_17.xml" => "Booklet/CY_Bklt_BkltConfig_17.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_18.xml" => "Booklet/CY_Bklt_BkltConfig_18.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_19.xml" => "Booklet/CY_Bklt_BkltConfig_19.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_20.xml" => "Booklet/CY_Bklt_BkltConfig_20.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_21.xml" => "Booklet/CY_Bklt_BkltConfig_21.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_22.xml" => "Booklet/CY_Bklt_BkltConfig_22.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_23.xml" => "Booklet/CY_Bklt_BkltConfig_23.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_24.xml" => "Booklet/CY_Bklt_BkltConfig_24.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_25.xml" => "Booklet/CY_Bklt_BkltConfig_25.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_26.xml" => "Booklet/CY_Bklt_BkltConfig_26.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_27.xml" => "Booklet/CY_Bklt_BkltConfig_27.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_28.xml" => "Booklet/CY_Bklt_BkltConfig_28.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_29.xml" => "Booklet/CY_Bklt_BkltConfig_29.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_30.xml" => "Booklet/CY_Bklt_BkltConfig_30.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_31.xml" => "Booklet/CY_Bklt_BkltConfig_31.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_32.xml" => "Booklet/CY_Bklt_BkltConfig_32.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_33.xml" => "Booklet/CY_Bklt_BkltConfig_33.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_34.xml" => "Booklet/CY_Bklt_BkltConfig_34.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_35.xml" => "Booklet/CY_Bklt_BkltConfig_35.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_36.xml" => "Booklet/CY_Bklt_BkltConfig_36.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_37.xml" => "Booklet/CY_Bklt_BkltConfig_37.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_38.xml" => "Booklet/CY_Bklt_BkltConfig_38.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_39.xml" => "Booklet/CY_Bklt_BkltConfig_39.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_40.xml" => "Booklet/CY_Bklt_BkltConfig_40.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_41.xml" => "Booklet/CY_Bklt_BkltConfig_41.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_42.xml" => "Booklet/CY_Bklt_BkltConfig_42.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_43.xml" => "Booklet/CY_Bklt_BkltConfig_43.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_44.xml" => "Booklet/CY_Bklt_BkltConfig_44.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_45.xml" => "Booklet/CY_Bklt_BkltConfig_45.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_46.xml" => "Booklet/CY_Bklt_BkltConfig_46.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_47.xml" => "Booklet/CY_Bklt_BkltConfig_47.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_48.xml" => "Booklet/CY_Bklt_BkltConfig_48.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_49.xml" => "Booklet/CY_Bklt_BkltConfig_49.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_50.xml" => "Booklet/CY_Bklt_BkltConfig_50.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_51.xml" => "Booklet/CY_Bklt_BkltConfig_51.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_52.xml" => "Booklet/CY_Bklt_BkltConfig_52.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_53.xml" => "Booklet/CY_Bklt_BkltConfig_53.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_54.xml" => "Booklet/CY_Bklt_BkltConfig_54.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_55.xml" => "Booklet/CY_Bklt_BkltConfig_55.xml",
      "sampledata/system-test/booklet-config/CY_Bklt_BkltConfig_56.xml" => "Booklet/CY_Bklt_BkltConfig_56.xml",
      "sampledata/system-test/test-controller/widgets/calc/CY_Bklt_Wdgt_Calc1.xml" => "Booklet/CY_Bklt_Wdgt_Calc1.xml",
      "sampledata/system-test/test-controller/widgets/calc/CY_Bklt_Wdgt_Calc2.xml" => "Booklet/CY_Bklt_Wdgt_Calc2.xml",
      "sampledata/system-test/test-controller/widgets/mol/CY_Bklt_Wdgt_Mol1.xml" => "Booklet/CY_Bklt_Wdgt_Mol1.xml",
      "sampledata/system-test/test-controller/widgets/per/CY_Bklt_Wdgt_Per1.xml" => "Booklet/CY_Bklt_Wdgt_Per1.xml",
      "sampledata/system-test/groupmon/CY_Bklt_GM-1.xml" => "Booklet/CY_Bklt_GM-1.xml",
      "sampledata/system-test/load-player/stars/CY_Bklt_Stars.xml" => "Booklet/CY_Bklt_Stars.xml",
      "sampledata/system-test/load-player/speed/CY_Bklt_Speed.xml" => "Booklet/CY_Bklt_Speed.xml",
      "sampledata/system-test/adaptive/CY_Bklt_Adap-1.xml" => "Booklet/CY_Bklt_Adap-1.xml",
      "sampledata/system-test/session-management/CY_Logins_SM.xml" => "Testtakers/CY_Logins_SM.xml",
      "sampledata/system-test/test-controller/CY_Logins_TestController.xml" => "Testtakers/CY_Logins_TestController.xml",
      "sampledata/system-test/booklet-config/CY_Logins_BkltConfig.xml" => "Testtakers/CY_Logins_BkltConfig.xml",
      "sampledata/system-test/groupmon/CY_Logins_GM.xml" => "Testtakers/CY_Logins_GM.xml",
      "sampledata/system-test/load-player/stars/CY_Logins_Stars.xml" => "Testtakers/CY_Logins_Stars.xml",
      "sampledata/system-test/load-player/speed/CY_Logins_Speed.xml" => "Testtakers/CY_Logins_Speed.xml",
      "sampledata/system-test/adaptive/CY_Logins_Adap.xml" => "Testtakers/CY_Logins_Adap.xml",
      "sampledata/system-test/test-controller/widgets/CY_Logins_Wdgt.xml" => "Testtakers/CY_Logins_Wdgt.xml",
      "sampledata/system-test/CY_SysCheck_2.xml" => "SysCheck/CY_SysCheck_2.xml",
      "sampledata/system-test/units/CY_Unit100.xml" => "Unit/CY_SAMPLE_UNIT100.XML",
      "sampledata/system-test/units/CY_Unit101.xml" => "Unit/CY_SAMPLE_UNIT101.XML",
      "sampledata/system-test/units/CY_Unit102.xml" => "Unit/CY_SAMPLE_UNIT102.XML",
      "sampledata/system-test/units/CY_Unit103.xml" => "Unit/CY_SAMPLE_UNIT103.XML",
      "sampledata/system-test/units/CY_Unit104.xml" => "Unit/CY_SAMPLE_UNIT104.XML",
      "sampledata/system-test/load-player/stars/CY-StarsUnit-001.xml" => "Unit/CY-StarsUnit-001.XML",
      "sampledata/system-test/load-player/speed/CY-SpeedUnit-001.xml" => "Unit/CY-SpeedUnit-001.XML",
      "sampledata/system-test/load-player/speed/CY-SpeedUnit-002.xml" => "Unit/CY-SpeedUnit-002.XML",
      "sampledata/system-test/test-controller/widgets/mol/CY_MolWdgt-1.xml" => "Unit/CY_MolWdgt-1.xml",
      "sampledata/system-test/test-controller/widgets/per/CY_PerWdgt-1.xml" => "Unit/CY_PerWdgt-1.xml",
      "sampledata/system-test/load-player/stars/CY-StarsUnit-001.vomd" => "Resource/CY-StarsUnit-001.vomd",
      "sampledata/system-test/load-player/stars/CY-StarsUnit-001.voud" => "Resource/CY-StarsUnit-001.voud",
      "sampledata/system-test/load-player/speed/CY-SpeedUnit-001.voud" => "Resource/CY-SpeedUnit-001.voud",
      "sampledata/system-test/load-player/speed/CY-SpeedUnit-002.voud" => "Resource/CY-SpeedUnit-002.voud",
      "sampledata/system-test/test-controller/widgets/mol/CY_MolWdgt-1.voud" => "Resource/CY_MolWdgt-1.voud",
      "sampledata/system-test/test-controller/widgets/per/CY_PerWdgt-1.voud" => "Resource/CY_PerWdgt-1.voud",
      "sampledata/system-test/load-player/stars/iqb-player-stars-0.6.40.html" => "Resource/iqb-player-stars-0.6.40.html",
      "sampledata/system-test/load-player/speed/iqb-player-speedtest-9.9.99-cypress.html" => "Resource/iqb-player-speedtest-9.9.99-cypress.html",
      "sampledata/system-test/test-controller/widgets/calc/calculator-widget-1.2.html" => "Resource/calculator-widget-1.2.html",
      "sampledata/system-test/test-controller/widgets/mol/iqb-player-aspect-3.1.2.html" => "Resource/iqb-player-aspect-3.1.2.html",
      "sampledata/system-test/test-controller/widgets/mol/molecule-editor-widget-1.2.html" => "Resource/molecule-editor-widget-1.2.html",
      "sampledata/system-test/test-controller/widgets/per/periodic-system-select-widget-1.2.html" => "Resource/periodic-system-select-widget-1.2.html"






    ]
  ];

  private function importSampleFile(int $workspaceId, string $source, string $target): void {
    $importFileName = ROOT_DIR . '/' . $source;

    if (!file_exists($importFileName)) {
      throw new Exception("File not found: `$importFileName`");
    }

    Storage::getDriver()->put(StoragePath::fromString(Workspace::getStorageDirectoryOf($workspaceId) . $target), $importFileName);
  }

  public function importSampleFiles(int $workspaceId, string $sampleFileSet = 'default'): void {
    foreach (self::sampleDataPaths[$sampleFileSet] as $source => $target) {
      $this->importSampleFile($workspaceId, $source, $target);
    }
  }

  /** a 1x1 PNG */
  public function getSampleScanImage(): string {
    return hex2bin('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da636460f85f0f0002870180eb47ba920000000049454e44ae426082');
  }
}
