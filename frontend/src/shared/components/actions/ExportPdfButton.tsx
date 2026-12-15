import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { Button } from '../forms/Button';
import { Alert } from '../feedback/Alert';
import { exportToPdf, type PdfExportOptions } from '../../export/exportToPdf';
import { messages } from '../../i18n/messages';
import styles from './ExportPdfButton.module.css';

const t = messages.pdfExport;

/** Props of the export button. */
export interface ExportPdfButtonProps {
  /**
   * Returns what to export. It is called at click time, so the PDF always
   * contains what the user sees at that moment (current filters and order).
   * May be asynchronous when the export needs to capture a chart image first.
   */
  getExport: () => PdfExportOptions | Promise<PdfExportOptions>;
  /**
   * Optional fallback used when chart capture fails. Returns the export
   * options without the chart image, so the user can still export the table.
   */
  getExportWithoutChart?: () => PdfExportOptions | Promise<PdfExportOptions>;
  /** Disables the button, e.g. while there is nothing to export. */
  disabled?: boolean;
}

/** Kind of export failure, used to show the appropriate user actions. */
type ExportErrorKind = 'capture' | 'generation';

/**
 * "Exportar PDF" button shared by the exercise list and the reports.
 *
 * @remarks
 * Shows a busy state while the PDF is generated (which also prevents double
 * clicks) and an error alert if the generation or chart capture fails.
 * When chart capture fails, the user can retry or export only the table.
 */
export function ExportPdfButton({
  getExport,
  getExportWithoutChart,
  disabled = false,
}: ExportPdfButtonProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [failed, setFailed] = useState<{ kind: ExportErrorKind; message: string } | null>(null);

  async function handleClick() {
    setFailed(null);
    setIsExporting(true);
    try {
      const options = await getExport();
      await exportToPdf(options);
    } catch (error) {
      const isCaptureError = error instanceof Error && error.message.includes('chart-capture');
      if (isCaptureError && getExportWithoutChart !== undefined) {
        setFailed({
          kind: 'capture',
          message: messages.pdfExport.captureFailed,
        });
      } else {
        setFailed({
          kind: 'generation',
          message: messages.pdfExport.failed,
        });
      }
    } finally {
      setIsExporting(false);
    }
  }

  async function retryWithChart() {
    setFailed(null);
    setIsExporting(true);
    try {
      const options = await getExport();
      await exportToPdf(options);
    } catch (error) {
      const isCaptureError = error instanceof Error && error.message.includes('chart-capture');
      if (isCaptureError && getExportWithoutChart !== undefined) {
        setFailed({
          kind: 'capture',
          message: messages.pdfExport.captureFailed,
        });
      } else {
        setFailed({
          kind: 'generation',
          message: messages.pdfExport.failed,
        });
      }
    } finally {
      setIsExporting(false);
    }
  }

  async function exportTableOnly() {
    setFailed(null);
    setIsExporting(true);
    if (getExportWithoutChart === undefined) {
      setIsExporting(false);
      return;
    }
    try {
      const options = await getExportWithoutChart();
      await exportToPdf(options);
    } catch {
      setFailed({
        kind: 'generation',
        message: messages.pdfExport.failed,
      });
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <Button
        variant="primary"
        icon={<FileDown size={18} />}
        iconPosition="start"
        isLoading={isExporting}
        disabled={disabled || isExporting}
        title={t.hint}
        onClick={() => void handleClick()}
      >
        {isExporting ? t.exporting : t.button}
      </Button>

      {failed !== null && (
        <div className={styles.errorPanel}>
          <Alert onDismiss={() => setFailed(null)}>
            {failed.kind === 'capture' ? failed.message : failed.message}
          </Alert>
          <div className={styles.errorActions}>
            {failed.kind === 'capture' && (
              <>
                <Button
                  variant="ghost"
                  onClick={() => void retryWithChart()}
                  disabled={isExporting}
                >
                  {messages.pdfExport.retryCapture}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => void exportTableOnly()}
                  disabled={isExporting || getExportWithoutChart === undefined}
                >
                  {messages.pdfExport.exportTableOnly}
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
