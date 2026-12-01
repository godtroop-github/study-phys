import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Sparkles, X } from 'lucide-react';
import {
  CONVEX_RULE_TABLE,
  MEMORY_MNEMONICS,
  STUDY_SUGGESTIONS,
} from '../optics/challenges';
import {
  CORE_CONCEPTS,
  IMAGE_TYPE_COMPARISON,
  OPTICAL_DEVICE_GUIDES,
  type GuideTabId,
} from '../optics/knowledge';
import type { ExperimentMode, OpticsState } from '../optics/types';

interface StudyGuideModalProps {
  open: boolean;
  initialTab?: GuideTabId;
  activeMode: ExperimentMode;
  onClose: () => void;
  onApplyPreset: (patch: Partial<OpticsState>) => void;
}

const GUIDE_TABS: { id: GuideTabId; label: string; icon: typeof BookOpen }[] = [
  { id: 'concepts', label: '核心概念（u·v·f / 实虚像）', icon: BookOpen },
  { id: 'optics', label: '四种镜子成像原理', icon: Compass },
  { id: 'rules', label: '凸透镜规律与口诀', icon: Sparkles },
];

export function StudyGuideModal({
  open,
  initialTab = 'concepts',
  activeMode,
  onClose,
  onApplyPreset,
}: StudyGuideModalProps) {
  const [activeTab, setActiveTab] = useState<GuideTabId>(initialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-guide-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-2.5 sm:p-4"
    >
      <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-[#0f172a] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 md:px-6 py-3.5">
          <div>
            <h2
              id="study-guide-title"
              className="font-display text-base md:text-lg font-semibold text-white"
            >
              初二物理光学 · 概念图解与成像原理
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              先弄懂「为什么这样成像」，再结合 3D 光路动手验证，比死记硬背快十倍
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭学习指南"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-navigation Tabs */}
        <div
          role="tablist"
          aria-label="学习指南栏目"
          className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-800 bg-slate-900/60 px-5 md:px-6 py-2"
        >
          {GUIDE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs md:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-5 md:px-6 py-4 space-y-5">
          {/* TAB 1: Core Concepts (u, v, f, O + Real vs Virtual + Upright vs Inverted) */}
          {activeTab === 'concepts' && (
            <>
              <section>
                <h3 className="text-sm font-semibold text-amber-300">
                  一、先认识光学里的 4 个核心符号（用生活画面秒懂）
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {CORE_CONCEPTS.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg border border-slate-800 bg-slate-900/75 p-3.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex h-7 w-7 items-center justify-center rounded-md border font-mono-num text-sm font-bold shrink-0 ${c.accentClass}`}
                        >
                          {c.symbol}
                        </span>
                        <h4 className="text-sm font-semibold text-white">{c.name}</h4>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-200">
                        {c.plainDefinition}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-amber-200/90">
                        <span className="font-semibold text-amber-300">生活类比：</span>
                        {c.everydayAnalogy}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        <span className="font-medium text-slate-300">3D 里看哪里：</span>
                        {c.inAppLookFor}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-sky-300">
                  二、实像 vs 虚像：到底差在哪里？
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-2">
                  {IMAGE_TYPE_COMPARISON.map((item) => (
                    <div
                      key={item.id}
                      className={`flex flex-col justify-between rounded-lg border p-4 ${item.accentBorder}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-white">{item.title}</h4>
                          <span className="text-[11px] font-medium text-slate-300">
                            {item.badge}
                          </span>
                        </div>
                        <dl className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-200">
                          <div>
                            <dt className="inline font-semibold text-slate-300">形成方式：</dt>
                            <dd className="inline">{item.howFormed}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold text-slate-300">光屏检验：</dt>
                            <dd className="inline">{item.screenTest}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold text-slate-300">正倒规律：</dt>
                            <dd className="inline">{item.orientationRule}</dd>
                          </div>
                          <div className="text-slate-400">
                            <dt className="inline font-medium text-slate-300">常见例子：</dt>
                            <dd className="inline">{item.examples}</dd>
                          </div>
                        </dl>
                      </div>
                      <div className="mt-3 pt-2.5 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyPreset(item.demoPatch);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/15 hover:text-amber-200 transition-colors cursor-pointer"
                        >
                          <span>{item.demoLabel}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-lg border border-pink-500/35 bg-pink-950/20 px-4 py-3 text-xs leading-relaxed text-slate-200">
                <span className="font-semibold text-pink-300">怎么一眼看懂「正立」和「倒立」？</span>
                开启底部的「双点光路（顶+底）」后，蜡烛顶部标为
                <span className="font-semibold text-amber-300">黄点 A</span>，底部标为
                <span className="font-semibold text-pink-300">粉点 B</span>
                （左图总是「黄上粉下」）。如果像变成
                <span className="font-semibold text-white">「粉上黄下」</span>
                ，说明上下翻转了＝<span className="font-semibold text-amber-300">倒立</span>；如果像依然是
                <span className="font-semibold text-white">「黄上粉下」</span>
                ，就是<span className="font-semibold text-emerald-300">正立</span>！
              </section>
            </>
          )}

          {/* TAB 2: Four Optical Devices Explained (WHY each result happens) */}
          {activeTab === 'optics' && (
            <section className="space-y-3.5">
              <p className="text-xs text-slate-400">
                四种成像装置的底层原理各不相同——抓住「会聚 / 发散 / 对称反射 / 直线传播」这四个关键词，就能推导出全部结论：
              </p>
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {OPTICAL_DEVICE_GUIDES.map((device) => {
                  const isCurrent = device.mode === activeMode;
                  return (
                    <article
                      key={device.mode}
                      className={`flex flex-col justify-between rounded-lg border p-4 ${
                        isCurrent
                          ? 'border-amber-400/70 bg-amber-950/15'
                          : 'border-slate-800 bg-slate-900/75'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-semibold text-white">{device.name}</h3>
                            <span className="text-xs text-slate-400">{device.shapeTag}</span>
                          </div>
                          {isCurrent && (
                            <span className="text-[11px] font-semibold text-amber-300">
                              当前实验
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                          <span className="font-medium text-sky-300">{device.opticalEffect}</span>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="text-slate-300">{device.physicsPrinciple}</span>
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-slate-200">
                          <span className="font-semibold text-amber-300">为什么会这样？</span>
                          {device.whyItHappens}
                        </p>

                        <p className="mt-2 text-xs leading-relaxed text-emerald-200/95">
                          <span className="font-semibold text-emerald-300">成像特点：</span>
                          {device.imageSummary}
                        </p>

                        <p className="mt-1.5 text-xs text-slate-400">
                          <span className="font-medium text-slate-300">生活应用：</span>
                          {device.applications}
                        </p>
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            onApplyPreset(device.demoPatch);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/15 hover:text-amber-200 transition-colors cursor-pointer"
                        >
                          <span>切到{device.name}验证</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB 3: Convex Lens Law Table, Study Suggestions & Mnemonics */}
          {activeTab === 'rules' && (
            <>
              <section>
                <h3 className="text-sm font-semibold text-sky-300">
                  凸透镜成像核心规律表（点击任意一行立即在 3D 光具座演示）
                </h3>
                <div className="mt-3 overflow-x-auto rounded-lg border border-slate-800">
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 bg-slate-900/90 text-slate-400">
                        <th className="px-3.5 py-2.5 font-medium">物距区间</th>
                        <th className="px-3.5 py-2.5 font-medium">像距区间</th>
                        <th className="px-3.5 py-2.5 font-medium">像的性质</th>
                        <th className="px-3.5 py-2.5 font-medium">常见应用</th>
                        <th className="px-3.5 py-2.5 text-right font-medium">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {CONVEX_RULE_TABLE.map((row) => (
                        <tr
                          key={row.zone}
                          className="hover:bg-slate-800/40 transition-colors"
                        >
                          <td className="px-3.5 py-2.5 font-mono-num font-semibold text-amber-300 whitespace-nowrap">
                            {row.zone}
                          </td>
                          <td className="px-3.5 py-2.5 font-mono-num text-slate-300 whitespace-nowrap">
                            {row.imageRange}
                          </td>
                          <td className="px-3.5 py-2.5 text-white whitespace-nowrap">
                            {row.nature}
                          </td>
                          <td className="px-3.5 py-2.5 text-slate-300 whitespace-nowrap">
                            {row.app}
                          </td>
                          <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                const v =
                                  Math.abs(row.presetU - row.presetF) < 0.2
                                    ? 24
                                    : row.presetU > row.presetF
                                      ? Math.min(
                                          46,
                                          Number(
                                            (
                                              (row.presetU * row.presetF) /
                                              (row.presetU - row.presetF)
                                            ).toFixed(1),
                                          ),
                                        )
                                      : 24;
                                onApplyPreset({
                                  mode: 'convex',
                                  objectDistance: row.presetU,
                                  focalLength: row.presetF,
                                  screenDistance: v,
                                  halfLensCovered: false,
                                });
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/15 hover:text-amber-200 transition-colors cursor-pointer"
                            >
                              <span>去观察</span>
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-emerald-300">
                  考前必背记忆口诀
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {MEMORY_MNEMONICS.map((m) => (
                    <div
                      key={m.title}
                      className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5"
                    >
                      <div className="text-xs font-semibold text-slate-400">{m.title}</div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-100">{m.body}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-sm font-semibold text-amber-300">
                  给初二同学的三步玩中学建议
                </h3>
                <div className="mt-3 grid grid-cols-1 gap-3.5 md:grid-cols-3">
                  {STUDY_SUGGESTIONS.map((item) => (
                    <div
                      key={item.step}
                      className="rounded-lg border border-slate-800 bg-slate-900/70 p-3.5"
                    >
                      <div className="font-mono-num text-xs font-semibold text-amber-400">
                        {item.step}.
                      </div>
                      <h4 className="mt-1 text-sm font-semibold text-white leading-snug">
                        {item.title}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
