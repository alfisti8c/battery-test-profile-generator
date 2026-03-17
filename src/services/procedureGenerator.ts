import type { TestProfile } from '../types/testProfile.ts';

/**
 * AI Integration Stub for generating test procedures.
 *
 * When integrating a real LLM (e.g. OpenAI GPT-4, Anthropic Claude):
 * 1. Replace the body of this function with an API call
 * 2. Pass the `promptTemplate` as the user/system message
 * 3. Return the LLM response text
 *
 * Example future integration:
 *
 *   const response = await fetch('https://api.openai.com/v1/chat/completions', {
 *     method: 'POST',
 *     headers: {
 *       'Content-Type': 'application/json',
 *       'Authorization': `Bearer ${apiKey}`,
 *     },
 *     body: JSON.stringify({
 *       model: 'gpt-4',
 *       messages: [
 *         { role: 'system', content: SYSTEM_PROMPT },
 *         { role: 'user', content: promptTemplate },
 *       ],
 *       temperature: 0.3,
 *     }),
 *   });
 *   const data = await response.json();
 *   return data.choices[0].message.content;
 */
export async function generateTestProcedureFromProfile(
  profile: TestProfile,
): Promise<string> {
  const elecUnit = profile.electricalMode === 'power' ? 'kW' : 'A';
  const socUnit = profile.socMode === 'soc' ? '%' : 'V';
  const socLabel = profile.socMode === 'soc' ? 'SOC' : 'Voltage';

  const totalDuration = profile.categories
    .filter((c) => c.enabled)
    .reduce((sum, c) => sum + c.timing.estimatedDurationMinutes, 0);

  // ── Prompt template (for future LLM integration) ──
  // This is the structured prompt that would be sent to an LLM.
  /*
   * ── LLM PROMPT TEMPLATE (for future integration) ──
   *
   * When connecting to a real LLM API (e.g. OpenAI, Anthropic), construct
   * the prompt as follows:
   *
   * SYSTEM: "You are an expert battery test engineer."
   *
   * USER: "Generate a detailed, technician-friendly test procedure
   *   document in Markdown from this profile definition:
   *   - Name: ${profile.name}
   *   - Electrical Mode: ${profile.electricalMode} (${elecUnit})
   *   - SOC Mode: ${profile.socMode} (${socUnit})
   *   - Repeat: ${profile.repeatCycleCount} cycles
   *   - Total: ${totalDuration} minutes
   *   - Categories: [serialized JSON of profile.categories]
   *
   *   Include: Title, Purpose, Scope, Preconditions, Equipment,
   *   Step-by-Step, Logging, Acceptance Criteria, Notes, Appendix."
   */

  // ── Simulated response (interpolated from actual profile data) ──

  await new Promise((resolve) => setTimeout(resolve, 800));

  const categorySteps = profile.categories
    .filter((c) => c.enabled)
    .map((cat, idx) => {
      const stepNum = idx + 1;
      const endConditionText = cat.timing.endConditionText?.trim();
      const timingNote = [
        cat.timing.isTimingCritical
          ? `**TIMING CRITICAL**: This step must run for exactly ${cat.timing.estimatedDurationMinutes} minutes (±1 min).`
          : `Estimated duration: ${cat.timing.estimatedDurationMinutes} minutes.`,
        endConditionText ? `**End condition**: ${endConditionText}` : '',
      ].filter(Boolean).join('\n\n');

      let elecDesc: string;
      if (cat.electrical.profileSource === 'template_cc_cv' && cat.electrical.ccCvConfig) {
        const cc = cat.electrical.ccCvConfig;
        elecDesc = `CC-CV charge: constant current **${Math.abs(cc.ccCurrentSetpoint)} ${elecUnit}** until ${cc.ccEndConditionType.replace(/_/g, ' ')} = ${cc.ccEndConditionValue}${cc.ccEndConditionUnit}, then constant voltage until |I| < ${Math.abs(cc.cvEndConditionValue)} ${elecUnit}.`;
      } else if (cat.electrical.profileSource === 'template_cc_dch' && cat.electrical.ccDchConfig) {
        const dch = cat.electrical.ccDchConfig;
        elecDesc = `CC-Dch: discharge at **${Math.abs(dch.dischargeCurrentSetpoint)} ${elecUnit}** until ${dch.endConditionType.replace(/_/g, ' ')} = ${dch.endConditionValue}${dch.endConditionUnit}, then 0 ${elecUnit}.`;
      } else if (cat.electrical.profileSource === 'constant') {
        elecDesc = `Maintain electrical load at **${cat.electrical.startValue} ${elecUnit}** (±${cat.electrical.tolerance ?? 0} ${elecUnit}).`;
      } else {
        elecDesc = `Ramp electrical load from **${cat.electrical.startValue} ${elecUnit}** to **${cat.electrical.endValue} ${elecUnit}** (±${cat.electrical.tolerance ?? 0} ${elecUnit}).`;
      }

      const socDesc = cat.soc.profileSource === 'constant'
        ? `Maintain ${socLabel} at **${cat.soc.startValue} ${socUnit}** (±${cat.soc.tolerance ?? 0} ${socUnit}).`
        : `${socLabel} transitions from **${cat.soc.startValue} ${socUnit}** to **${cat.soc.endValue} ${socUnit}** during this phase (±${cat.soc.tolerance ?? 0} ${socUnit}).`;

      return `### Step ${stepNum}: ${cat.displayName}

${timingNote}

#### Electrical Load
${elecDesc}

#### ${socLabel} Window
${socDesc}

#### Environment Conditions
| Parameter | Setpoint | Tolerance |
|-----------|----------|-----------|
| Ambient Temperature | ${cat.environment.ambientTemperature.startValue}${cat.environment.ambientTemperature.startValue !== cat.environment.ambientTemperature.endValue ? ` → ${cat.environment.ambientTemperature.endValue}` : ''} °C | ±${cat.environment.ambientTemperature.tolerance ?? 0} °C |
| Fluid Temperature | ${cat.environment.fluidTemperature.startValue}${cat.environment.fluidTemperature.startValue !== cat.environment.fluidTemperature.endValue ? ` → ${cat.environment.fluidTemperature.endValue}` : ''} °C | ±${cat.environment.fluidTemperature.tolerance ?? 0} °C |
| Fluid Flowrate | ${cat.environment.fluidFlowrate.startValue}${cat.environment.fluidFlowrate.startValue !== cat.environment.fluidFlowrate.endValue ? ` → ${cat.environment.fluidFlowrate.endValue}` : ''} ${cat.environment.fluidFlowrate.units || 'kg/h'} | ±${cat.environment.fluidFlowrate.tolerance ?? 0} ${cat.environment.fluidFlowrate.units || 'kg/h'} |

#### Procedure
1. Verify all environment conditions are within tolerance before proceeding.
2. ${cat.electrical.startValue !== 0 ? `Apply electrical load as specified above.` : `Ensure electrical load remains at 0 ${elecUnit} (rest condition).`}
3. Monitor ${socLabel} continuously. ${cat.soc.startValue !== cat.soc.endValue ? `Expect transition from ${cat.soc.startValue} to ${cat.soc.endValue} ${socUnit}.` : `Maintain at ${cat.soc.startValue} ${socUnit}.`}
4. ${endConditionText ? `Proceed to next step when: ${endConditionText}` : cat.timing.isTimingCritical ? `Wait for the full ${cat.timing.estimatedDurationMinutes}-minute duration before proceeding.` : `Proceed to next step once ${socLabel} target is reached or duration elapsed.`}
5. Record all measurements at the logging interval specified below.
`;
    })
    .join('\n---\n\n');

  return `# Battery Test Procedure: ${profile.name}

**Document Version**: ${profile.version}
**Generated**: ${new Date().toISOString().split('T')[0]}
**Profile ID**: ${profile.id}

---

## 1. Purpose

This procedure defines the step-by-step instructions for executing the "${profile.name}" battery test profile. The test evaluates battery pack performance under controlled electrical loading, thermal, and state-of-charge conditions across ${profile.categories.filter((c) => c.enabled).length} sequential phases.${profile.repeatCycleCount > 1 ? ` The full sequence repeats **${profile.repeatCycleCount} times**.` : ''}

## 2. Scope

This procedure applies to EV battery pack-level testing using the ${profile.electricalMode === 'power' ? 'power-controlled' : 'current-controlled'} test mode with ${profile.socMode === 'soc' ? 'SOC percentage' : 'terminal voltage'} monitoring. Total estimated test duration: **${totalDuration * profile.repeatCycleCount} minutes** (${(totalDuration * profile.repeatCycleCount / 60).toFixed(1)} hours).

## 3. Preconditions

Before starting the test:

1. Verify the battery pack is connected to the test bench with all safety interlocks engaged.
2. Confirm the data acquisition system is operational and recording.
3. Verify coolant circuit is filled, bled, and circulating at the specified flowrate.
4. Confirm the climatic chamber (if used) is at the specified ambient temperature.
5. Verify the battery pack initial ${socLabel} is approximately **${profile.categories[0]?.soc.startValue ?? 50} ${socUnit}**.
6. Ensure all emergency stop circuits are functional.
7. Review and sign the risk assessment for this test.

## 4. Equipment

| Equipment | Specification |
|-----------|--------------|
| Battery Cycler | Capable of ±${Math.max(...profile.categories.map((c) => Math.abs(c.electrical.startValue)), ...profile.categories.map((c) => Math.abs(c.electrical.endValue)))} ${elecUnit} ${profile.electricalMode} control |
| Coolant Conditioning Unit | Temperature range ${profile.categories[0]?.environment.fluidTemperature.minBound ?? -40} to ${profile.categories[0]?.environment.fluidTemperature.maxBound ?? 80} °C |
| Climatic Chamber | Temperature range ${profile.categories[0]?.environment.ambientTemperature.minBound ?? -40} to ${profile.categories[0]?.environment.ambientTemperature.maxBound ?? 60} °C |
| Data Acquisition System | Min. 1 Hz sampling for voltage, current, temperature |
| Safety System | Interlock, emergency stop, thermal runaway detection |

## 5. Step-by-Step Test Instructions

${categorySteps}

${profile.repeatCycleCount > 1 ? `## 5a. Cycle Repetition

After completing all ${profile.categories.filter((c) => c.enabled).length} steps above, repeat the entire sequence from Step 1. Total cycles to complete: **${profile.repeatCycleCount}**.

` : ''}## 6. Logging Requirements

- **Sampling Rate**: Minimum 1 Hz for voltage, current, and temperature channels
- **Channels**: Pack voltage, pack current, cell voltages (all cells), cell temperatures (representative), coolant inlet/outlet temperature, coolant flowrate, ambient temperature
- **Events**: Log timestamps for each phase transition (start/stop of each category)
- **File Format**: CSV or TDMS with ISO 8601 timestamps

## 7. Test Completion Criteria

The test is considered successfully completed when:

1. All ${profile.categories.filter((c) => c.enabled).length} phases have been executed${profile.repeatCycleCount > 1 ? ` for all ${profile.repeatCycleCount} cycles` : ''}.
2. No safety limits were breached during the test.
3. All data channels recorded without gaps or errors.
4. Final ${socLabel} is within ±${profile.categories[profile.categories.length - 1]?.soc.tolerance ?? 1} ${socUnit} of the target end value.

## 8. Safety Notes

- Do not leave the test unattended during active charging/discharging phases.
- If any cell temperature exceeds the maximum safe operating temperature, abort the test immediately.
- In case of thermal runaway indication, activate emergency stop and follow the facility thermal runaway response procedure.

## 9. Appendix: Test Profile Summary

| Phase | Duration | Electrical | ${socLabel} Start | ${socLabel} End | Ambient T | Fluid T | Flowrate |
|-------|----------|-----------|------------|----------|-----------|---------|----------|
${profile.categories
  .filter((c) => c.enabled)
  .map((c) => `| ${c.displayName} | ${c.timing.estimatedDurationMinutes} min | ${c.electrical.startValue}→${c.electrical.endValue} ${elecUnit} | ${c.soc.startValue} ${socUnit} | ${c.soc.endValue} ${socUnit} | ${c.environment.ambientTemperature.startValue} °C | ${c.environment.fluidTemperature.startValue} °C | ${c.environment.fluidFlowrate.startValue} ${c.environment.fluidFlowrate.units || 'kg/h'} |`)
  .join('\n')}

---

*This procedure was generated by the Battery Test Profile Generator. Review and approve before use.*
`;
}
