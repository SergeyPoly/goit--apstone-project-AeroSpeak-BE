import { z } from 'zod';

/**
 * Scenario content schemas (spec, section 13).
 * Content files in /content are validated against these at startup, so a
 * broken scenario stops the deploy instead of failing for a user.
 */

const id = z
  .string()
  .min(1)
  .regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, 'use lowercase kebab-case or snake_case ids');

export const requiredElementSchema = z.object({
  id,
  label: z.string().min(1),
  acceptedVariants: z.array(z.string().min(1)).min(1),
  weight: z.number().positive(),
  critical: z.boolean().optional(),
});

/**
 * UI metadata: what the practice screen shows for a step. Does not affect scoring.
 * Without it the frontend shows the aerodrome ground chart (aircraft on the ground).
 */
export const stepVisualSchema = z.discriminatedUnion('kind', [
  // Drills: the text to read out, e.g. a frequency or registration.
  z.object({
    kind: z.literal('text'),
    text: z.string().min(1),
    caption: z.string().min(1).optional(),
  }),
  // Traffic pattern: circuit diagram with the aircraft position (in, joining or leaving the circuit).
  z.object({
    kind: z.literal('pattern'),
    side: z.enum(['left', 'right']),
    position: z.enum(['overhead', 'upwind', 'crosswind', 'downwind', 'base', 'final', 'leaving']),
    runway: z.string().min(1),
  }),
  // Aerodrome airspace (CTR / ATZ): VFR operations chart with the aircraft at a VFR reporting point.
  z.object({
    kind: z.literal('airspace'),
    // VFR reporting point name as in the AIP, e.g. "Delta". The aerodrome comes from the briefing.
    point: z.string().min(1),
    direction: z.enum(['inbound', 'outbound']),
  }),
  // On the ground, when the aircraft has moved from the briefing "Position" (e.g. lined up after
  // "line up and wait"): aerodrome chart with the aircraft at this spot. Put {{runway}} in it, so
  // every variant shows the aircraft on its own runway in use.
  // Over the aerodrome: aerodrome airspace chart with the aircraft above the ARP on this heading
  // (degrees, 360 = north), e.g. en route steps with no chart of their own.
  z.object({
    kind: z.literal('overhead'),
    heading: z.number().int().min(1).max(360),
  }),
  z.object({
    kind: z.literal('ground'),
    // Same wording as the briefing "Position", e.g. "Lined up runway {{runway}}".
    position: z.string().min(1),
  }),
]);

export const scenarioStepSchema = z
  .object({
    id,
    type: z.enum([
      'basic_drill',
      'pilot_request',
      'atc_instruction',
      'pilot_readback',
      'self_announce',
    ]),
    speaker: z.enum(['pilot', 'atc']),
    prompt: z.string().min(1),
    atcText: z.string().min(1).optional(),
    /** Path of the pre-generated ATC audio in the frontend `public/` folder. */
    atcAudio: z.string().min(1).optional(),
    /**
     * What ATC says when a readback misses a critical element: "<callsign>, negative, I say
     * again, <instruction>". Derived from atcText for readback steps; write it only to override.
     */
    atcCorrection: z.string().min(1).optional(),
    /** Derived from atcCorrection like atcAudio from atcText. */
    atcCorrectionAudio: z.string().min(1).optional(),
    expectedPilotResponse: z.string().min(1),
    requiredElements: z.array(requiredElementSchema).min(1),
    criticalElements: z.array(id).optional(),
    phraseologyReferenceId: z.string().optional(),
    visual: stepVisualSchema.optional(),
  })
  .superRefine((step, ctx) => {
    const elementIds = new Set(step.requiredElements.map((e) => e.id));
    if (elementIds.size !== step.requiredElements.length) {
      ctx.addIssue({ code: 'custom', message: 'duplicate requiredElements ids' });
    }
    for (const criticalId of step.criticalElements ?? []) {
      if (!elementIds.has(criticalId)) {
        ctx.addIssue({
          code: 'custom',
          path: ['criticalElements'],
          message: `unknown element id "${criticalId}"`,
        });
      }
    }
    if (step.type === 'pilot_readback' && !step.atcText) {
      ctx.addIssue({ code: 'custom', path: ['atcText'], message: 'readback steps need atcText' });
    }
    if (step.atcCorrection && step.type !== 'pilot_readback') {
      ctx.addIssue({
        code: 'custom',
        path: ['atcCorrection'],
        message: 'only readback steps get a correction',
      });
    }
  });

/** A document the note is based on: "ICAO Doc 9432", section "4.4 Taxi instructions". */
export const referenceSchema = z.object({
  source: z.string().min(1),
  section: z.string().min(1).optional(),
  url: z.string().url().optional(),
});

/**
 * The lesson overview shown before practice. It explains the rules, not the answer:
 * no sample transmission that matches what the scenario expects.
 */
export const phraseologyNoteSchema = z.object({
  id,
  title: z.string().min(1),
  shortExplanation: z.string().min(1),
  overview: z.array(z.string().min(1)).min(1),
  whyItMatters: z.string().optional(),
  references: z.array(referenceSchema).min(1),
});

export const scenarioSchema = z
  .object({
    id,
    title: z.string().min(1),
    packId: id,
    difficulty: z.enum(['easy', 'medium', 'hard']),
    estimatedDurationSec: z.number().int().positive(),
    objective: z.string().min(1),
    briefing: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })).optional(),
    phraseologyNote: phraseologyNoteSchema,
    steps: z.array(scenarioStepSchema).min(1),
  })
  .superRefine((scenario, ctx) => {
    const stepIds = new Set(scenario.steps.map((s) => s.id));
    if (stepIds.size !== scenario.steps.length) {
      ctx.addIssue({ code: 'custom', path: ['steps'], message: 'duplicate step ids' });
    }
  });

export const practicePackSchema = z.object({
  id,
  title: z.string().min(1),
  description: z.string().min(1),
  order: z.number().int(),
  recommendedForBeginners: z.boolean().optional(),
});

export const packsFileSchema = z.array(practicePackSchema).min(1);

export type RequiredElement = z.infer<typeof requiredElementSchema>;
export type StepVisual = z.infer<typeof stepVisualSchema>;
export type ScenarioStep = z.infer<typeof scenarioStepSchema>;
export type Scenario = z.infer<typeof scenarioSchema>;
export type PracticePack = z.infer<typeof practicePackSchema>;
