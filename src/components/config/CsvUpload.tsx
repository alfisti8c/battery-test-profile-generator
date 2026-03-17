import { useCallback } from 'react';
import Papa from 'papaparse';
import type { ProfilePoint } from '../../types/testProfile.ts';

interface Props {
  onImport: (points: ProfilePoint[]) => void;
  durationSeconds: number;
}

export default function CsvUpload({ onImport, durationSeconds }: Props) {
  const handleFile = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      Papa.parse<Record<string, string>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const points: ProfilePoint[] = [];
          for (const row of results.data) {
            const timeKey = Object.keys(row).find(
              (k) => k.toLowerCase().includes('time') || k.toLowerCase() === 't' || k.toLowerCase() === 's',
            );
            const valKey = Object.keys(row).find(
              (k) => !k.toLowerCase().includes('time') && k.toLowerCase() !== 't' && k.toLowerCase() !== 's',
            );

            if (timeKey && valKey) {
              const t = parseFloat(row[timeKey]);
              const v = parseFloat(row[valKey]);
              if (!isNaN(t) && !isNaN(v) && t >= 0 && t <= durationSeconds) {
                points.push({ timeSeconds: t, value: v });
              }
            }
          }

          points.sort((a, b) => a.timeSeconds - b.timeSeconds);

          if (points.length > 0) {
            onImport(points);
          } else {
            alert(
              'No valid data points found. CSV must have a time column (e.g. "time_s") and a value column. ' +
              'Time values must be in seconds within the category duration.',
            );
          }
        },
        error: (err) => {
          alert(`CSV parse error: ${err.message}`);
        },
      });

      e.target.value = '';
    },
    [onImport, durationSeconds],
  );

  return (
    <div className="space-y-1">
      <label className="block text-xs text-gray-500">
        Upload CSV (columns: time_s, value)
      </label>
      <input
        type="file"
        accept=".csv,.tsv,.txt"
        onChange={handleFile}
        className="block w-full text-xs text-gray-500 file:mr-2 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
      />
      <p className="text-xs text-gray-400">
        Max duration: {Math.round(durationSeconds)}s
      </p>
    </div>
  );
}
