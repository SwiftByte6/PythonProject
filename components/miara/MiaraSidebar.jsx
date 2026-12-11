'use client';

import React from 'react';
import { FiChevronDown, FiChevronRight, FiRotateCcw, FiX } from 'react-icons/fi';
import ExpressionPanel from './ExpressionPanel';
import EyeControlPanel from './EyeControlPanel';
import MouthControlPanel from './MouthControlPanel';
import EyebrowControlPanel from './EyebrowControlPanel';
import BodyControlPanel from './BodyControlPanel';
import AnimationPanel from './AnimationPanel';
import PhysicsPanel from './PhysicsPanel';
import AppearancePanel from './AppearancePanel';
import InteractionPanel from './InteractionPanel';
import PresetManager from './PresetManager';
import { STUDIO_BACKGROUNDS } from '@/lib/miara/modelConfig';

const SECTIONS = [
  { id: 'character', title: '1. Character' },
  { id: 'emotions', title: '2. Emotions' },
  { id: 'eyes', title: '3. Eyes' },
  { id: 'mouth', title: '4. Mouth' },
  { id: 'eyebrows', title: '5. Eyebrows' },
  { id: 'body', title: '6. Body' },
  { id: 'animations', title: '7. Animations' },
  { id: 'physics', title: '8. Physics' },
  { id: 'appearance', title: '9. Clothing / Appearance' },
  { id: 'interaction', title: '10. Interaction' },
  { id: 'presets', title: '11. Custom Presets' },
];

export default function MiaraSidebar({
  open,
  onCloseMobile,
  openSections,
  onToggleSection,
  status,
  metadata,
  backgroundId,
  onChangeBackground,
  zoom,
  onChangeZoom,
  onResetView,
  expressionSelection,
  onSelectEmotion,
  onSelectEye,
  onSelectMouth,
  onSelectBrow,
  manualOverrides,
  currentValues,
  onSliderChange,
  onResetAllExpressions,
  onResetParamGroup,
  animationState,
  onSelectScene,
  onPlayAnimation,
  onPauseAnimation,
  onStopAnimation,
  onToggleLoop,
  onChangeSpeed,
  onChangeBlend,
  onReturnToIdle,
  physics,
  onChangePhysics,
  onResetPhysics,
  appearance,
  onSelectOutfit,
  onTogglePart,
  onToggleMasterOutfit,
  onToggleSceneOption,
  onToggleDrawable,
  onResetOutfit,
  interaction,
  onChangeInteraction,
  onTriggerRegion,
  onResetInteraction,
  customPresets,
  onSaveCurrentPreset,
  onApplyPreset,
  onDeletePreset,
}) {
  const openSet = new Set(openSections || ['character', 'emotions']);

  const renderSectionBody = (id) => {
    switch (id) {
      case 'character':
        return (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Miara (miara_pro_t03)</span>
                <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                  {status}
                </span>
              </div>
              <p className="text-[11px] text-slate-600">
                {metadata.parameterList?.length || 0} parameters • {metadata.parts?.length || 0} parts •{' '}
                {metadata.drawables?.length || 0} ArtMeshes
              </p>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="font-medium text-slate-700">Viewport Zoom</span>
                <span className="font-mono text-[10px] text-slate-500">
                  {Math.round(zoom * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.4}
                max={3}
                step={0.05}
                value={zoom}
                onChange={(e) => onChangeZoom(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
              />
            </div>

            <div className="space-y-1">
              <span className="text-[11px] font-medium text-slate-700">Studio Background</span>
              <div className="grid grid-cols-3 gap-1">
                {STUDIO_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => onChangeBackground(bg.id)}
                    className={`px-2 py-1 rounded-lg border text-[10px] font-semibold truncate ${
                      backgroundId === bg.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {bg.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onResetView}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700"
            >
              <FiRotateCcw className="w-3.5 h-3.5" /> Center &amp; Fit Complete Character
            </button>
          </div>
        );

      case 'emotions':
        return (
          <ExpressionPanel
            activeEmotionId={expressionSelection.emotionId}
            onSelectEmotion={onSelectEmotion}
            onResetAll={onResetAllExpressions}
          />
        );

      case 'eyes':
        return (
          <EyeControlPanel
            activeEyeId={expressionSelection.eyeId}
            onSelectEye={onSelectEye}
            paramMetadata={metadata.parameters || {}}
            manualOverrides={manualOverrides}
            currentValues={currentValues}
            onSliderChange={onSliderChange}
            onResetEyeParams={(ids) =>
              onResetParamGroup(ids || ['ParamEyeLOpen', 'ParamEyeROpen', 'ParamEyeBallX', 'ParamEyeBallY'], 'eyes')
            }
          />
        );

      case 'mouth':
        return (
          <MouthControlPanel
            activeMouthId={expressionSelection.mouthId}
            onSelectMouth={onSelectMouth}
            paramMetadata={metadata.parameters || {}}
            manualOverrides={manualOverrides}
            currentValues={currentValues}
            onSliderChange={onSliderChange}
            onResetMouthParams={(ids) =>
              onResetParamGroup(ids || ['ParamMouthForm', 'ParamMouthOpenY'], 'mouth')
            }
          />
        );

      case 'eyebrows':
        return (
          <EyebrowControlPanel
            activeBrowId={expressionSelection.browId}
            onSelectBrow={onSelectBrow}
            paramMetadata={metadata.parameters || {}}
            manualOverrides={manualOverrides}
            currentValues={currentValues}
            onSliderChange={onSliderChange}
            onResetBrowParams={(ids) =>
              onResetParamGroup(
                ids || [
                  'ParamBrowLY',
                  'ParamBrowLX',
                  'ParamBrowRY',
                  'ParamBrowRX',
                  'ParamBrowLAngle',
                  'ParamBrowRAngle',
                  'ParamBrowLForm',
                  'ParamBrowRForm',
                ],
                'eyebrows'
              )
            }
          />
        );

      case 'body':
        return (
          <BodyControlPanel
            paramMetadata={metadata.parameters || {}}
            manualOverrides={manualOverrides}
            currentValues={currentValues}
            breathingIntensity={interaction.breathingIntensity ?? 1}
            onChangeBreathingIntensity={(val) =>
              onChangeInteraction({ breathingIntensity: val })
            }
            onSliderChange={onSliderChange}
            onResetGroup={(ids) => onResetParamGroup(ids)}
          />
        );

      case 'animations':
        return (
          <AnimationPanel
            animationState={animationState}
            onSelectScene={onSelectScene}
            onPlay={onPlayAnimation}
            onPause={onPauseAnimation}
            onStop={onStopAnimation}
            onToggleLoop={onToggleLoop}
            onChangeSpeed={onChangeSpeed}
            onChangeBlend={onChangeBlend}
            onReturnToIdle={onReturnToIdle}
          />
        );

      case 'physics':
        return (
          <PhysicsPanel
            physics={physics}
            onChangePhysics={onChangePhysics}
            onResetPhysics={onResetPhysics}
          />
        );

      case 'appearance':
        return (
          <AppearancePanel
            appearance={appearance}
            drawables={metadata.drawables || []}
            onSelectOutfit={onSelectOutfit}
            onTogglePart={onTogglePart}
            onToggleMasterOutfit={onToggleMasterOutfit}
            onToggleSceneOption={onToggleSceneOption}
            onToggleDrawable={onToggleDrawable}
            onResetOutfit={onResetOutfit}
          />
        );

      case 'interaction':
        return (
          <InteractionPanel
            interaction={interaction}
            onChangeInteraction={onChangeInteraction}
            onTriggerRegion={onTriggerRegion}
            onResetInteraction={onResetInteraction}
          />
        );

      case 'presets':
        return (
          <PresetManager
            customPresets={customPresets}
            onSaveCurrentPreset={onSaveCurrentPreset}
            onApplyPreset={onApplyPreset}
            onDeletePreset={onDeletePreset}
          />
        );

      default:
        return null;
    }
  };

  return (
    <aside
      className={`${
        open ? 'flex' : 'hidden lg:flex'
      } fixed inset-y-0 right-0 z-40 lg:static w-full max-w-[380px] xl:w-[400px] shrink-0 h-full bg-white border-l border-slate-200 flex-col shadow-xl lg:shadow-none`}
      aria-label="Miara Studio Controls"
    >
      {/* Sidebar Header */}
      <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50/70 shrink-0">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Rig &amp; Studio Inspector
          </h2>
          <p className="text-[11px] text-slate-500">
            Real-time Live2D parameters &amp; appearance
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onResetAllExpressions}
            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700"
          >
            Reset Face
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 lg:hidden"
            title="Close controls"
          >
            <FiX className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collapsible Scrollable Sections */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-200">
        {SECTIONS.map((sec) => {
          const isOpen = openSet.has(sec.id);
          return (
            <section key={sec.id} className="bg-white">
              <button
                type="button"
                onClick={() => onToggleSection(sec.id)}
                className="w-full px-4 py-2.5 flex items-center justify-between text-left hover:bg-slate-50 transition"
              >
                <span className="text-xs font-bold text-slate-800">{sec.title}</span>
                {isOpen ? (
                  <FiChevronDown className="w-4 h-4 text-slate-500" />
                ) : (
                  <FiChevronRight className="w-4 h-4 text-slate-400" />
                )}
              </button>
              {isOpen && <div className="px-4 pb-3.5 pt-0.5">{renderSectionBody(sec.id)}</div>}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
