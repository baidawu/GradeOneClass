/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from "react";
import * as XLSX from "xlsx";
import { Upload, FileSpreadsheet, Eye, Sparkles, Check, AlertCircle } from "lucide-react";
import { StudentScore } from "../types";

interface FileUploadProps {
  onDataLoaded: (students: StudentScore[], exams: string[]) => void;
  hasData: boolean;
}

export default function FileUpload({ onDataLoaded, hasData }: FileUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Parse Excel file or CSV
  const parseFile = (file: File) => {
    setError(null);
    setIsSuccess(false);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: "array" });
        
        if (workbook.SheetNames.length === 0) {
          throw new Error("Excel 文件中没有工作表 (Sheet)");
        }
        
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Parse rows as raw 2D array
        const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        if (rawRows.length < 2) {
          throw new Error("工作表中的数据不足（必须包含表头和至少一行学生数据）");
        }
        
        // Header preprocessing
        const rawHeaders = rawRows[0];
        if (!rawHeaders || rawHeaders.length === 0) {
          throw new Error("表格首行（表头）为空");
        }
        
        // Clean headers
        const headers = rawHeaders.map((h) => String(h || "").trim());
        
        // Find Student Name Column
        let nameColIndex = -1;
        const nameKeywords = ["姓名", "学生", "name", "student", "学号", "成员", "考生"];
        for (let i = 0; i < headers.length; i++) {
          if (nameKeywords.some((keyword) => headers[i].toLowerCase().includes(keyword))) {
            nameColIndex = i;
            break;
          }
        }
        
        // If no matching header, default to first column (index 0)
        if (nameColIndex === -1) {
          nameColIndex = 0;
        }
        
        const studentsList: StudentScore[] = [];
        const detectedExamsSet = new Set<string>();
        
        // Traverse data rows
        for (let r = 1; r < rawRows.length; r++) {
          const row = rawRows[r];
          if (!row || row.length === 0) continue;
          
          const nameVal = String(row[nameColIndex] || "").trim();
          if (!nameVal) continue; // Skip empty rows
          
          const studentScores: Record<string, number> = {};
          
          for (let c = 0; c < headers.length; c++) {
            if (c === nameColIndex) continue;
            
            const examName = headers[c];
            if (!examName) continue; // Skip custom/unnamed headers
            
            const rawVal = row[c];
            if (rawVal !== undefined && rawVal !== null && rawVal !== "") {
              const numericVal = parseFloat(String(rawVal));
              if (!isNaN(numericVal)) {
                studentScores[examName] = numericVal;
                detectedExamsSet.add(examName);
              }
            }
          }
          
          studentsList.push({
            name: nameVal,
            scores: studentScores,
          });
        }
        
        const examsList = Array.from(detectedExamsSet);
        if (studentsList.length === 0) {
          throw new Error("未能成功解析任何学生的有效成绩数据，请检查表格是否包含数值型成绩。");
        }
        if (examsList.length === 0) {
          throw new Error("未能识别出任何有效的考试科目或考试批次列（成绩必须为数字，且具有科目表头）。");
        }
        
        onDataLoaded(studentsList, examsList);
        setIsSuccess(true);
        setTimeout(() => setIsSuccess(false), 3000);
      } catch (err: any) {
        setError(err.message || "解析文件时发生未知错误，请检查文件格式。");
      }
    };
    
    reader.onerror = () => {
      setError("读取文件失败，请尝试重新上传。");
    };
    
    reader.readAsArrayBuffer(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      parseFile(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      parseFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  // Generate Sample High-Quality Mock Academic Dataset
  const loadDemoData = () => {
    const demoStudentsRaw = [
      { name: "张伟", base: 82, factor: 1.0 },
      { name: "王芳", base: 88, factor: 1.05 },
      { name: "李杰", base: 74, factor: 0.95 },
      { name: "刘洋", base: 92, factor: 1.08 },
      { name: "陈静", base: 85, factor: 1.02 },
      { name: "杨光", base: 79, factor: 0.98 },
      { name: "赵敏", base: 95, factor: 1.12 }, // Academic Top Star
      { name: "周涛", base: 65, factor: 0.8 },  // Struggling hard
      { name: "吴磊", base: 80, factor: 0.99 },
      { name: "孙悦", base: 83, factor: 1.01 },
      { name: "高宇", base: 71, factor: 0.88 },
      { name: "黄超", base: 89, factor: 1.04 },
      { name: "马莉", base: 60, factor: 1.1 },  // High variability / high CV
      { name: "徐豪", base: 77, factor: 0.93 },
      { name: "朱丹", base: 91, factor: 1.06 },
    ];

    const demoExams = [
      "第一次阶段月考",
      "期中诊断考试",
      "第三次模拟考",
      "理综科目联考",
      "期末期终大考",
    ];

    const studentsList: StudentScore[] = demoStudentsRaw.map((stud) => {
      const scores: Record<string, number> = {};
      
      demoExams.forEach((exam, idx) => {
        // Create dynamic grades mimicking natural performance fluctuations
        // Add outlier to Ma Li on Exam 1 for interesting stats, and high coefficient of variation
        let deviation = (Math.sin(idx * 1.5 + stud.base) * 6) + (Math.cos(idx * 2) * 3);
        
        // Ma Li has volatile grades
        if (stud.name === "马莉") {
          deviation = idx === 0 ? -18 : idx === 3 ? 15 : idx === 4 ? 22 : 2;
        }
        
        let score = stud.base * stud.factor + deviation;
        
        // Random slight noise
        const noise = ((stud.base * idx) % 7) - 3;
        score += noise;

        // Clip to standard grading bounds [0, 100]
        score = Math.max(0, Math.min(100, Math.round(score * 10) / 10));
        scores[exam] = score;
      });

      return {
        name: stud.name,
        scores,
      };
    });

    onDataLoaded(studentsList, demoExams);
    setFileName("演示成绩单_2026学年.xlsx");
    setIsSuccess(true);
    setError(null);
    setTimeout(() => setIsSuccess(false), 2500);
  };

  return (
    <div id="file-upload-block" className="space-y-4">
      <div
        id="file-dropzone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${
          dragActive
            ? "border-blue-500 bg-blue-50/50 scale-[1.01]"
            : "border-slate-200 hover:border-blue-400 bg-white"
        }`}
      >
        <input
          id="file-input-hidden"
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={handleChange}
          className="hidden"
        />

        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-full">
            <Upload className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <p className="text-base font-semibold text-slate-800">
              拖拽 Excel / CSV 文件到此处，或{" "}
              <button
                id="file-choose-button"
                onClick={onButtonClick}
                className="text-blue-600 font-bold hover:text-blue-700 underline focus:outline-none transition-colors cursor-pointer"
              >
                点此浏览本地文件
              </button>
            </p>
            <p className="text-sm text-slate-400">
              支持扩展名：.xlsx, .xls, .csv
            </p>
          </div>

          <div className="pt-2">
            <p className="text-xs text-slate-500 bg-slate-50 border border-slate-100 rounded-lg py-2 px-4 max-w-md mx-auto">
              💡 表格结构提示：列名包含“姓名”或“学生”作为第一列，其余各列作为科目/考试名称，行存储每位学生的得分（如：姓名、第一次月考、期中成绩...）。
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 py-2">
        <div className="flex items-center space-x-2 text-slate-500">
          <FileSpreadsheet className="w-4 h-4" />
          <span className="text-sm font-medium">
            {fileName ? (
              <span className="text-blue-600 font-semibold">{fileName}</span>
            ) : (
              "未导入任何数据表"
            )}
          </span>
        </div>

        <button
          id="load-demo-data-button"
          onClick={loadDemoData}
          className="inline-flex items-center space-x-2 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-emerald-700 hover:from-emerald-100 hover:to-teal-100 text-xs font-semibold py-2 px-4 rounded-xl transition duration-250 cursor-pointer shadow-xs active:scale-[0.98]"
        >
          <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>加载标准演示成绩数据</span>
        </button>
      </div>

      {/* Success Banner */}
      {isSuccess && (
        <div id="upload-success-alert" className="flex items-center space-x-3 p-4 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-xl animate-fade-in">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-sm font-medium">数据表加载成功！系统已自动生成趋势图与统计分析指标。</p>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div id="upload-error-alert" className="flex items-start space-x-3 p-4 bg-rose-50 border border-rose-100 text-rose-800 rounded-xl animate-fade-in">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold">表格数据包解析错误</h4>
            <p className="text-xs text-rose-600 leading-relaxed">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
