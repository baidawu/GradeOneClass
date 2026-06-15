/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  AreaChart,
  Area
} from "recharts";
import { Search, User, TrendingUp, ShieldAlert, Award, ArrowUp, ArrowDown, HelpCircle, Sigma } from "lucide-react";
import { StudentScore, StudentStats, ExamStats } from "../types";
import { computeStudentStats } from "../utils/statistics";

interface StudentSearchProps {
  students: StudentScore[];
  exams: string[];
  examStats: Record<string, ExamStats>;
}

export default function StudentSearch({ students, exams, examStats }: StudentSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStudentName, setSelectedStudentName] = useState<string>(
    students[0]?.name || ""
  );

  // Filter students based on search
  const filteredStudents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return students;
    return students.filter(s => s.name.toLowerCase().includes(query));
  }, [students, searchQuery]);

  // Adjust active student if the selected student is not in the filtered list
  const activeStudent = useMemo(() => {
    let student = students.find(s => s.name === selectedStudentName);
    if (!student && filteredStudents.length > 0) {
      student = filteredStudents[0];
    }
    return student;
  }, [students, selectedStudentName, filteredStudents]);

  const studentStats = useMemo(() => {
    if (!activeStudent) return null;
    return computeStudentStats(activeStudent, students, exams);
  }, [activeStudent, students, exams]);

  // If no students
  if (students.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 text-center text-slate-500 shadow-sm border border-slate-100">
        请先在上方导入成绩数据文件
      </div>
    );
  }

  // Generate dataset for student-wise chart
  const userChartData = useMemo(() => {
    if (!activeStudent) return [];
    return exams.map(exam => {
      const personalScore = activeStudent.scores[exam];
      const classAverage = examStats[exam]?.mean || 0;
      const classMedian = examStats[exam]?.percentiles.p50 || 0;
      return {
        name: exam,
        "学生成绩": personalScore !== undefined ? personalScore : null,
        "班级平均": Math.round(classAverage * 10) / 10,
        "中位数(P50)": Math.round(classMedian * 10) / 10,
      };
    });
  }, [activeStudent, exams, examStats]);

  // Describe CV level of the student
  const getCVInterpretation = (cv: number) => {
    const cvPercent = (cv * 100).toFixed(2);
    if (cv === 0) {
      return {
        rating: "绝对匀速/无起伏",
        color: "text-blue-600 bg-blue-50 border-blue-100",
        desc: "各轮考试得分一模一样，无任何成绩波动。"
      };
    } else if (cv < 0.06) {
      return {
        rating: "极致稳定",
        color: "text-emerald-700 bg-emerald-50 border-emerald-100",
        desc: `变异系数 (${cvPercent}%) 极低。表现犹如磐石般稳定，日常测试与关键大考心理素质过硬，各知识点巩固极佳。`
      };
    } else if (cv < 0.12) {
      return {
        rating: "状态平稳",
        color: "text-blue-700 bg-blue-50 border-blue-100",
        desc: `变异系数 (${cvPercent}%) 处于标准区间。状态良好稳定，在可以接受的地方发生轻微波动，学科知识大体扎实。`
      };
    } else if (cv < 0.20) {
      return {
        rating: "波动起伏",
        color: "text-amber-700 bg-amber-50 border-amber-100",
        desc: `变异系数 (${cvPercent}%) 稍高。近期成绩起伏较大，可能受到考试题型、知识盲区或者大考阶段状态调整不当的影响。`
      };
    } else {
      return {
        rating: "高变异/极不稳定",
        color: "text-rose-700 bg-rose-50 border-rose-100",
        desc: `变异系数 (${cvPercent}%) 极高。分数极度不均匀，出现了特别低或高的情况，存在非常明显的偏科或考试发挥大幅度两极分化的异常现象。`
      };
    }
  };

  const getPersonalSkewnessInterpretation = (skew: number) => {
    if (skew > 0.5) {
      return "多轮成绩中存在极少数超凡高分，其余大量分数集中在中下位置（自主突破少，大多及格线上游荡）";
    } else if (skew < -0.5) {
      return "多轮成绩保持在高分区域，仅由于少数几轮偶尔失手或出现个别不及格拉低水平（底线很高，实力稳妥）";
    } else {
      return "多次考试分数在平均分两侧分布比较均匀，整体发挥均衡，没有向极高分或极低分严重倾斜。";
    }
  };

  return (
    <div id="student-search-tab" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Search sidebar panel */}
      <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col space-y-4 max-h-[680px]">
        <div>
          <h3 className="text-sm font-bold text-slate-800">班级名册查找</h3>
          <p className="text-xs text-slate-400 mt-0.5">全班共 {students.length} 位学生，可快速搜索姓名</p>
        </div>

        {/* Search input field */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="student-search-input"
            type="text"
            placeholder="输入名字查找，例如：张伟"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs pl-9 pr-4 py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-blue-500 rounded-xl outline-none transition-all duration-200"
          />
        </div>

        {/* Student items scroll window */}
        <div className="overflow-y-auto space-y-1 pr-1 custom-scrollbar flex-1">
          {filteredStudents.length > 0 ? (
            filteredStudents.map((stud) => {
              const baseScores = (Object.values(stud.scores) as number[]).filter(v => v !== null && !isNaN(v));
              const avg = baseScores.length > 0 ? (baseScores.reduce((a: number, b: number) => a + b, 0) / baseScores.length).toFixed(1) : "0.0";
              const isSelected = activeStudent?.name === stud.name;
              
              return (
                <button
                  id={`student-search-item-${stud.name}`}
                  key={stud.name}
                  onClick={() => setSelectedStudentName(stud.name)}
                  className={`w-full text-left p-3 rounded-xl flex items-center justify-between transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-blue-600 text-white shadow-xs font-bold"
                      : "hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <div className={`p-1.5 rounded-lg shrink-0 ${
                      isSelected ? "bg-white/20 text-white" : "bg-blue-50 text-blue-600"
                    }`}>
                      <User className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold">{stud.name}</span>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] uppercase font-semibold ${
                      isSelected ? "text-blue-100" : "text-slate-400"
                    }`}>
                      均分
                    </span>
                    <span className="text-xs font-mono font-bold block leading-none mt-0.5">
                      {avg}
                    </span>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="text-center py-8 text-xs text-slate-400">
              未查询到匹配的学生
            </div>
          )}
        </div>
      </div>

      {/* Main Single Student Profile Analysis Report */}
      <div className="lg:col-span-8 space-y-6">
        {activeStudent && studentStats ? (
          <>
            {/* Student metadata title header */}
            <div className="bg-gradient-to-r from-slate-800 to-blue-950 p-6 rounded-2xl text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-500/20 text-blue-400 flex items-center justify-center rounded-2xl border border-blue-400/30 font-bold text-lg select-none">
                  {activeStudent.name.charAt(0)}
                </div>
                <div>
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <span>{activeStudent.name}</span>
                    <span className="text-xs font-medium tracking-wide bg-blue-500/30 text-blue-200 border border-blue-400/20 py-0.5 px-2 rounded-full">
                      学业诊断报告
                    </span>
                  </h2>
                  <p className="text-xs text-slate-300 mt-1">
                    在当前导出的 {exams.length} 轮考试中共有 {studentStats.scoresList.length} 轮有效成绩记录
                  </p>
                </div>
              </div>

              {/* General stability rating badge */}
              <div className="text-right">
                <span className="text-[10px] text-blue-300 uppercase block font-semibold">波动状态评级</span>
                <span className={`inline-block text-xs font-bold border px-3 py-1 rounded-xl mt-1.5 ${getCVInterpretation(studentStats.coefficientOfVariation).color}`}>
                  {getCVInterpretation(studentStats.coefficientOfVariation).rating}
                </span>
              </div>
            </div>

            {/* Core KPI Statistical Dimensions Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {/* Individual Mean */}
              <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-slate-400 text-[10px] font-bold block uppercase">多次平均成绩</span>
                  <p className="text-2xl font-black text-slate-800 mt-1.5 font-mono">{studentStats.mean.toFixed(2)}</p>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">均分表现水平</p>
              </div>

              {/* Volatility StdDev */}
              <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-slate-400 text-[10px] font-bold block uppercase">波动标准差</span>
                  <p className="text-2xl font-black text-slate-800 mt-1.5 font-mono">{studentStats.stdDev.toFixed(2)}</p>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">偏离平均分的程度</p>
              </div>

              {/* Coefficient of Variation (CV) as requested */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between relative overflow-hidden group">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-blue-600 font-bold text-[10px] block uppercase">变异系数 (CV)</span>
                    <HelpCircle className="w-3.5 h-3.5 text-blue-300 cursor-help" title="多次成绩标准差 / 多次成绩平均分" />
                  </div>
                  <p className="text-2xl font-black text-blue-600 mt-1.5 font-mono">
                    {(studentStats.coefficientOfVariation * 100).toFixed(2)}%
                  </p>
                </div>
                {/* CV formula representation strictly matching user's constraint */}
                <div className="text-[9px] text-slate-400 mt-2 border-t border-slate-50 pt-1 font-serif text-[10px]">
                  公式: <span className="font-sans font-semibold">σ / μ</span> = {studentStats.stdDev.toFixed(1)} / {studentStats.mean.toFixed(1)}
                </div>
              </div>

              {/* Personal Skewness */}
              <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex flex-col justify-between">
                <div>
                  <span className="text-slate-400 text-[10px] font-bold block uppercase">分值偏度 (Skewness)</span>
                  <p className="text-2xl font-black text-slate-800 mt-1.5 font-mono">
                    {studentStats.skewness > 0 ? "+" : ""}
                    {studentStats.skewness.toFixed(3)}
                  </p>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">分值重心左/右偏倾向</p>
              </div>
            </div>

            {/* Consistency Assessment Box */}
            <div className="bg-slate-50 rounded-2xl border border-slate-100 p-4 space-y-2">
              <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-slate-500" />
                <span>变异系数与成绩波动评测分析：</span>
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {getCVInterpretation(studentStats.coefficientOfVariation).desc}
              </p>
              {studentStats.scoresList.length >= 3 && (
                <p className="text-xs text-slate-400 italic pt-1 border-t border-slate-200/60">
                  <span className="font-semibold text-slate-500">偏度释义: </span>
                  {getPersonalSkewnessInterpretation(studentStats.skewness)}
                </p>
              )}
            </div>

            {/* Individual Score Comparison Curve */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  <span>历次考试成绩与班级对比趋势</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">将个人成绩走势与班级均值、中位数放置在同一对比线上</p>
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={userChartData} margin={{ top: 15, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <YAxis domain={["dataMin - 15", "dataMax + 10"]} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#1e293b",
                        borderRadius: "12px",
                        border: "none",
                        color: "white",
                        fontSize: "12px"
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                    <Line
                      name={`${activeStudent.name}的成绩`}
                      type="monotone"
                      dataKey="学生成绩"
                      stroke="#2563eb"
                      strokeWidth={3}
                      activeDot={{ r: 7 }}
                      dot={{ r: 5 }}
                    />
                    <Line
                      name="班级平均分"
                      type="monotone"
                      dataKey="班级平均"
                      stroke="#ec4899"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={{ r: 3 }}
                    />
                    <Line
                      name="班级中位数(P50)"
                      type="monotone"
                      dataKey="中位数(P50)"
                      stroke="#06b6d4"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Score Breakdowns Grid with Class Rankings */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-bold text-slate-800">各次考试个人得分明细与定位</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-600">
                  <thead className="bg-slate-50 uppercase text-[10px] font-semibold text-slate-400">
                    <tr>
                      <th className="py-3 px-4 rounded-l-xl">考试批次</th>
                      <th className="py-3 px-3">个人得分</th>
                      <th className="py-3 px-3">全班平均 / 中位</th>
                      <th className="py-3 px-3">相对平均差</th>
                      <th className="py-3 px-3">班级百分位(RP)</th>
                      <th className="py-3 px-4 rounded-r-xl">极佳对照</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {exams.map(exam => {
                      const score = activeStudent.scores[exam];
                      const stats = examStats[exam];
                      if (score === undefined || score === null) return null;
                      
                      const diff = score - (stats?.mean || 0);
                      const isAbove = diff >= 0;
                      const rp = studentStats.percentileRoles[exam] || 0;

                      return (
                        <tr key={exam} className="hover:bg-slate-50/50 transition-colors">
                          <td className="py-3.5 px-4 font-semibold text-slate-800">{exam}</td>
                          <td className="py-3.5 px-3 font-mono font-bold text-slate-900">{score} 分</td>
                          <td className="py-3.5 px-3 text-slate-500 font-mono">
                            {stats?.mean.toFixed(1)} / {stats?.percentiles.p50.toFixed(1)}
                          </td>
                          <td className={`py-3.5 px-3 font-semibold font-mono ${isAbove ? "text-emerald-600" : "text-rose-600"}`}>
                            {isAbove ? "+" : ""}
                            {diff.toFixed(1)}
                          </td>
                          <td className="py-3.5 px-3">
                            <span className="font-semibold text-blue-600 font-mono">{rp}%</span>
                            <span className="text-[10px] text-slate-400 block">击败全班 {rp}% 学生</span>
                          </td>
                          <td className="py-3.5 px-4">
                            {isAbove ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg">
                                <ArrowUp className="w-3 h-3" /> 高于平均
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-lg">
                                <ArrowDown className="w-3 h-3" /> 低于平均
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className="bg-white rounded-2xl p-12 text-center text-slate-400 border border-slate-100">
            没有查找到任何学生记录，请重新输入关键字进行过滤。
          </div>
        )}
      </div>
    </div>
  );
}
