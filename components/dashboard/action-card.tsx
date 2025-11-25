'use client';

import { useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Upload, X, FileSpreadsheet, Loader2 } from 'lucide-react';

interface ActionCardProps {
  onGenerate: () => void;
  onUpload: (file: File) => void;
  onRemoveFile?: () => void;
  uploadedFile?: File | null;
  helperContent?: ReactNode;
  isGenerating?: boolean;
  canGenerateReport?: boolean;
}

export function ActionCard({
  onGenerate,
  onUpload,
  onRemoveFile,
  uploadedFile,
  helperContent,
  isGenerating = false,
  canGenerateReport = false,
}: ActionCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onUpload(file);
    }
    // Reset value to allow selecting the same file again
    event.target.value = '';
  };

  const handleRemoveFile = () => {
    if (onRemoveFile) {
      onRemoveFile();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Data / Generate Report</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileChange}
        />
        
        {uploadedFile ? (
          <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-md border">
            <FileSpreadsheet className="h-5 w-5 text-green-600" />
            <span className="flex-1 text-sm font-medium truncate">{uploadedFile.name}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRemoveFile}
              className="h-8 w-8 p-0 hover:bg-red-100 hover:text-red-600"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button
            variant="outline"
            className="w-full justify-start h-12 text-base"
            onClick={handleUploadClick}
            type="button"
          >
            <Upload className="mr-2 h-4 w-4" />
            Upload Excel / CSV
          </Button>
        )}
        
        <Button
          variant="default"
          className="w-full justify-start h-12 text-base bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 shadow-lg shadow-blue-500/30"
          onClick={onGenerate}
          disabled={!uploadedFile || !canGenerateReport || isGenerating}
          type="button"
        >
          {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isGenerating ? 'Generating All Reports...' : 'Generate Business Report'}
        </Button>
        {helperContent ? <div className="text-sm">{helperContent}</div> : null}
      </CardContent>
    </Card>
  );
}
