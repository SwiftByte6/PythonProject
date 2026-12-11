'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MiaraCharacterController } from '@/lib/miara/characterController';
import {
  getDefaultMiaraState,
  loadMiaraLocalState,
  saveMiaraLocalState,
} from '@/lib/miara/storage';
import MiaraCanvas from './MiaraCanvas';
import MiaraSidebar from './MiaraSidebar';

export default function MiaraStudio() {
  const containerRef = useRef(null);
  const controllerRef = useRef(null);
  const reactionTimerRef = useRef(null);

  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [metadata, setMetadata] = useState({
    parameters: {},
    parameterList: [],
    parts: [],
    drawables: [],
  });

  // UI state backed by isolated localStorage persistence
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [openSections, setOpenSections] = useState(['character', 'emotions']);
  const [backgroundId, setBackgroundId] = useState('subtle_studio');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [activeReactionLabel, setActiveReactionLabel] = useState('');

  const [expressionSelection, setExpressionSelection] = useState({
    emotionId: 'neutral',
    eyeId: 'normal',
    mouthId: 'closed',
    browId: 'relaxed',
  });
  const [manualOverrides, setManualOverrides] = useState({});
  const [currentValues, setCurrentValues] = useState({});

  const [animationState, setAnimationState] = useState(
    () => getDefaultMiaraState().animation
  );
  const [physics, setPhysics] = useState(() => getDefaultMiaraState().physics);
  const [appearance, setAppearance] = useState(
    () => getDefaultMiaraState().appearance
  );
  const [interaction, setInteraction] = useState(() => ({
    ...getDefaultMiaraState().interaction,
    breathingIntensity: 1,
  }));
  const [customPresets, setCustomPresets] = useState([]);

  const showReactionPill = useCallback((text) => {
    setActiveReactionLabel(text);
    if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
    reactionTimerRef.current = setTimeout(() => setActiveReactionLabel(''), 2400);
  }, []);

  useEffect(() => {
    const saved = loadMiaraLocalState();
    setOpenSections(saved.studio.openSections || ['character', 'emotions']);
    setBackgroundId(saved.studio.backgroundId || 'subtle_studio');
    setZoom(saved.studio.zoom ?? 1);
    setAnimationState(saved.animation);
    setPhysics(saved.physics);
    setAppearance(saved.appearance);
    setInteraction((prev) => ({ ...prev, ...saved.interaction }));
    setCustomPresets(saved.customPresets || []);

    const container = containerRef.current;
    if (!container) return undefined;

    const controller = new MiaraCharacterController();
    controllerRef.current = controller;
    let active = true;

    setStatus('loading');
    setError(null);

    controller
      .mount(
        container,
        {
          appearance: saved.appearance,
          physics: saved.physics,
          interaction: saved.interaction,
          animation: saved.animation,
          zoom: saved.studio.zoom ?? 1,
        },
        {
          onAnimationStateChange: (nextAnim) => {
            if (!active) return;
            setAnimationState(nextAnim);
          },
          onRegionTriggered: (region) => {
            if (!active) return;
            setExpressionSelection((prev) => ({
              ...prev,
              emotionId: region.reactionEmotion,
            }));
            showReactionPill(`${region.label} → ${region.reactionEmotion}`);
          },
        }
      )
      .then((meta) => {
        if (!active || !meta) return;
        setMetadata(meta);
        setCurrentValues(controller.snapshotCurrentPoseValues());
        setStatus('ready');
      })
      .catch((err) => {
        if (!active) return;
        console.error('Miara Live2D mount failed:', err);
        setError(err?.message || 'Failed to load Miara model.');
        setStatus('error');
      });

    return () => {
      active = false;
      if (reactionTimerRef.current) clearTimeout(reactionTimerRef.current);
      controller.destroy();
      controllerRef.current = null;
    };
  }, [showReactionPill]);

  // View handlers
  const handleChangeBackground = useCallback((id) => {
    setBackgroundId(id);
    saveMiaraLocalState({ studio: { backgroundId: id } });
  }, []);

  const handleChangeZoom = useCallback((nextZoom) => {
    setZoom(nextZoom);
    controllerRef.current?.setViewTransform({ zoom: nextZoom });
    saveMiaraLocalState({ studio: { zoom: nextZoom } });
  }, []);

  const handleOffsetChange = useCallback((x, y) => {
    setOffset({ x, y });
    controllerRef.current?.setViewTransform({ offsetX: x, offsetY: y });
  }, []);

  const handleResetView = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    controllerRef.current?.resetView();
    saveMiaraLocalState({ studio: { zoom: 1 } });
  }, []);

  const handleToggleSection = useCallback((secId) => {
    setOpenSections((prev) => {
      const exists = prev.includes(secId);
      const next = exists ? prev.filter((id) => id !== secId) : [...prev, secId];
      saveMiaraLocalState({ studio: { openSections: next } });
      return next;
    });
  }, []);

  // Expression & Slider handlers
  const handleSelectEmotion = useCallback((emotion) => {
    const next = {
      emotionId: emotion.id,
      eyeId: emotion.eyePreset || 'normal',
      mouthId: emotion.mouthPreset || 'closed',
      browId: emotion.browPreset || 'relaxed',
    };
    setExpressionSelection(next);
    setManualOverrides({});
    controllerRef.current?.clearManualOverrides();
    controllerRef.current?.setExpressionSelection(next);
  }, []);

  const handleSelectEye = useCallback((eyeId) => {
    setExpressionSelection((prev) => ({ ...prev, eyeId }));
    controllerRef.current?.clearManualOverrides([
      'ParamEyeLOpen',
      'ParamEyeROpen',
      'ParamEyeBallX',
      'ParamEyeBallY',
    ]);
    setManualOverrides((prev) => {
      const next = { ...prev };
      delete next.ParamEyeLOpen;
      delete next.ParamEyeROpen;
      delete next.ParamEyeBallX;
      delete next.ParamEyeBallY;
      return next;
    });
    controllerRef.current?.setExpressionSelection({ eyeId });
  }, []);

  const handleSelectMouth = useCallback((mouthId) => {
    setExpressionSelection((prev) => ({ ...prev, mouthId }));
    controllerRef.current?.clearManualOverrides(['ParamMouthForm', 'ParamMouthOpenY']);
    setManualOverrides((prev) => {
      const next = { ...prev };
      delete next.ParamMouthForm;
      delete next.ParamMouthOpenY;
      return next;
    });
    controllerRef.current?.setExpressionSelection({ mouthId });
  }, []);

  const handleSelectBrow = useCallback((browId) => {
    const browIds = [
      'ParamBrowLY',
      'ParamBrowLX',
      'ParamBrowRY',
      'ParamBrowRX',
      'ParamBrowLAngle',
      'ParamBrowRAngle',
      'ParamBrowLForm',
      'ParamBrowRForm',
    ];
    setExpressionSelection((prev) => ({ ...prev, browId }));
    controllerRef.current?.clearManualOverrides(browIds);
    setManualOverrides((prev) => {
      const next = { ...prev };
      browIds.forEach((id) => delete next[id]);
      return next;
    });
    controllerRef.current?.setExpressionSelection({ browId });
  }, []);

  const handleSliderChange = useCallback((paramId, value) => {
    setManualOverrides((prev) => ({ ...prev, [paramId]: value }));
    controllerRef.current?.setManualOverride(paramId, value);
  }, []);

  const handleResetParamGroup = useCallback((ids, category = '') => {
    controllerRef.current?.clearManualOverrides(ids);
    setManualOverrides((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
    if (category === 'eyes') {
      setExpressionSelection((p) => ({ ...p, eyeId: 'normal' }));
      controllerRef.current?.setExpressionSelection({ eyeId: 'normal' });
    } else if (category === 'mouth') {
      setExpressionSelection((p) => ({ ...p, mouthId: 'closed' }));
      controllerRef.current?.setExpressionSelection({ mouthId: 'closed' });
    } else if (category === 'eyebrows') {
      setExpressionSelection((p) => ({ ...p, browId: 'relaxed' }));
      controllerRef.current?.setExpressionSelection({ browId: 'relaxed' });
    }
  }, []);

  const handleResetAllExpressions = useCallback(() => {
    setExpressionSelection({
      emotionId: 'neutral',
      eyeId: 'normal',
      mouthId: 'closed',
      browId: 'relaxed',
    });
    setManualOverrides({});
    controllerRef.current?.resetAllExpressions();
  }, []);

  // Animation handlers
  const updateAnimPref = useCallback((nextAnim) => {
    setAnimationState(nextAnim);
    saveMiaraLocalState({ animation: nextAnim });
  }, []);

  const handleSelectScene = useCallback(
    (sceneId) => {
      controllerRef.current?.animation.playScene(sceneId, { force: true });
      const next = { ...animationState, activeScene: sceneId, isPlaying: true };
      updateAnimPref(next);
    },
    [animationState, updateAnimPref]
  );

  // Physics handlers
  const handleChangePhysics = useCallback((partial) => {
    setPhysics((prev) => {
      const next = { ...prev, ...partial };
      controllerRef.current?.physics.setConfig(next);
      saveMiaraLocalState({ physics: next });
      return next;
    });
  }, []);

  const handleResetPhysics = useCallback(() => {
    const def = getDefaultMiaraState().physics;
    setPhysics(def);
    controllerRef.current?.physics.setConfig(def);
    saveMiaraLocalState({ physics: def });
  }, []);

  // Appearance / Clothing handlers
  const commitAppearance = useCallback((next) => {
    setAppearance(next);
    controllerRef.current?.setAppearance(next);
    saveMiaraLocalState({ appearance: next });
  }, []);

  const handleSelectOutfit = useCallback(
    (preset) => {
      if (!preset.available) return;
      commitAppearance({
        ...appearance,
        outfitId: preset.id,
        hiddenParts: [...preset.hiddenParts],
        hiddenDrawables: [],
      });
    },
    [appearance, commitAppearance]
  );

  const handleTogglePart = useCallback(
    (part) => {
      const ids = [part.id, ...(part.alsoToggle || [])];
      const set = new Set(appearance.hiddenParts || []);
      const currentlyHidden = set.has(part.id);
      ids.forEach((id) => {
        if (currentlyHidden) set.delete(id);
        else set.add(id);
      });
      commitAppearance({
        ...appearance,
        outfitId: 'custom',
        hiddenParts: Array.from(set),
      });
    },
    [appearance, commitAppearance]
  );

  const handleToggleMasterOutfit = useCallback(
    (ids, shouldHide) => {
      const set = new Set(appearance.hiddenParts || []);
      ids.forEach((id) => {
        if (shouldHide) set.add(id);
        else set.delete(id);
      });
      commitAppearance({
        ...appearance,
        outfitId: shouldHide ? 'custom' : 'original',
        hiddenParts: Array.from(set),
      });
    },
    [appearance, commitAppearance]
  );

  const handleToggleSceneOption = useCallback(
    (key) => {
      commitAppearance({
        ...appearance,
        [key]: !appearance[key],
      });
    },
    [appearance, commitAppearance]
  );

  const handleToggleDrawable = useCallback(
    (drawableId) => {
      const set = new Set(appearance.hiddenDrawables || []);
      if (set.has(drawableId)) set.delete(drawableId);
      else set.add(drawableId);
      commitAppearance({
        ...appearance,
        hiddenDrawables: Array.from(set),
      });
    },
    [appearance, commitAppearance]
  );

  const handleResetOutfit = useCallback(() => {
    const def = getDefaultMiaraState().appearance;
    commitAppearance({
      ...def,
      hideBackdrop: appearance.hideBackdrop,
      hideFairy: appearance.hideFairy,
    });
  }, [appearance.hideBackdrop, appearance.hideFairy, commitAppearance]);

  // Interaction handlers
  const handleChangeInteraction = useCallback((partial) => {
    setInteraction((prev) => {
      const next = { ...prev, ...partial };
      controllerRef.current?.setInteraction(next);
      saveMiaraLocalState({ interaction: next });
      return next;
    });
  }, []);

  const handleResetInteraction = useCallback(() => {
    const def = { ...getDefaultMiaraState().interaction, breathingIntensity: 1 };
    setInteraction(def);
    controllerRef.current?.resetInteractionState();
    saveMiaraLocalState({ interaction: def });
  }, []);

  // Custom Preset handlers (local persistence)
  const handleSaveCurrentPreset = useCallback(
    (name) => {
      const newPreset = {
        id: `preset-${Date.now()}`,
        name,
        expressionSelection: { ...expressionSelection },
        manualOverrides: { ...manualOverrides },
      };
      setCustomPresets((prev) => {
        const next = [newPreset, ...prev];
        saveMiaraLocalState({ customPresets: next });
        return next;
      });
    },
    [expressionSelection, manualOverrides]
  );

  const handleApplyPreset = useCallback((preset) => {
    if (!preset) return;
    const sel = preset.expressionSelection || {
      emotionId: 'neutral',
      eyeId: 'normal',
      mouthId: 'closed',
      browId: 'relaxed',
    };
    const overrides = preset.manualOverrides || {};
    setExpressionSelection(sel);
    setManualOverrides(overrides);
    controllerRef.current?.setExpressionSelection(sel);
    controllerRef.current?.clearManualOverrides();
    Object.entries(overrides).forEach(([k, v]) => {
      controllerRef.current?.setManualOverride(k, v);
    });
  }, []);

  const handleDeletePreset = useCallback((id) => {
    setCustomPresets((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveMiaraLocalState({ customPresets: next });
      return next;
    });
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-slate-100 text-slate-900">
      <MiaraCanvas
        containerRef={containerRef}
        status={status}
        error={error}
        backgroundId={backgroundId}
        onChangeBackground={handleChangeBackground}
        zoom={zoom}
        onChangeZoom={handleChangeZoom}
        offsetX={offset.x}
        offsetY={offset.y}
        onOffsetChange={handleOffsetChange}
        onResetView={handleResetView}
        onStageClick={(x, y) => controllerRef.current?.handleStageClick(x, y)}
        activeReactionLabel={activeReactionLabel}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((p) => !p)}
      />

      <MiaraSidebar
        open={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        openSections={openSections}
        onToggleSection={handleToggleSection}
        status={status}
        metadata={metadata}
        backgroundId={backgroundId}
        onChangeBackground={handleChangeBackground}
        zoom={zoom}
        onChangeZoom={handleChangeZoom}
        onResetView={handleResetView}
        expressionSelection={expressionSelection}
        onSelectEmotion={handleSelectEmotion}
        onSelectEye={handleSelectEye}
        onSelectMouth={handleSelectMouth}
        onSelectBrow={handleSelectBrow}
        manualOverrides={manualOverrides}
        currentValues={currentValues}
        onSliderChange={handleSliderChange}
        onResetAllExpressions={handleResetAllExpressions}
        onResetParamGroup={handleResetParamGroup}
        animationState={animationState}
        onSelectScene={handleSelectScene}
        onPlayAnimation={() => {
          controllerRef.current?.animation.play();
          updateAnimPref({ ...animationState, isPlaying: true });
        }}
        onPauseAnimation={() => {
          controllerRef.current?.animation.pause();
          updateAnimPref({ ...animationState, isPlaying: false });
        }}
        onStopAnimation={() => {
          controllerRef.current?.animation.stop();
          updateAnimPref({ ...animationState, activeScene: 'NONE', isPlaying: false });
        }}
        onToggleLoop={(loop) => {
          controllerRef.current?.animation.setLoop(loop);
          updateAnimPref({ ...animationState, loop });
        }}
        onChangeSpeed={(speed) => {
          controllerRef.current?.animation.setSpeed(speed);
          updateAnimPref({ ...animationState, speed });
        }}
        onChangeBlend={(blendWeight) => {
          controllerRef.current?.animation.setBlendWeight(blendWeight);
          updateAnimPref({ ...animationState, blendWeight });
        }}
        onReturnToIdle={() => {
          controllerRef.current?.animation.returnToIdle();
          updateAnimPref({ ...animationState, activeScene: 'Idle', isPlaying: true });
        }}
        physics={physics}
        onChangePhysics={handleChangePhysics}
        onResetPhysics={handleResetPhysics}
        appearance={appearance}
        onSelectOutfit={handleSelectOutfit}
        onTogglePart={handleTogglePart}
        onToggleMasterOutfit={handleToggleMasterOutfit}
        onToggleSceneOption={handleToggleSceneOption}
        onToggleDrawable={handleToggleDrawable}
        onResetOutfit={handleResetOutfit}
        interaction={interaction}
        onChangeInteraction={handleChangeInteraction}
        onTriggerRegion={(region) => controllerRef.current?.triggerRegionReaction(region)}
        onResetInteraction={handleResetInteraction}
        customPresets={customPresets}
        onSaveCurrentPreset={handleSaveCurrentPreset}
        onApplyPreset={handleApplyPreset}
        onDeletePreset={handleDeletePreset}
      />
    </div>
  );
}
