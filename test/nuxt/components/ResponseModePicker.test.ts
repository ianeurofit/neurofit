import { beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ResponseModePicker from '~/components/assessment/ResponseModePicker.vue'

describe('AssessmentResponseModePicker', () => {
  beforeEach(() => localStorage.clear())

  it('T-HU046-01 emits the chosen way and remembers it', async () => {
    const wrapper = await mountSuspended(ResponseModePicker, { props: { modelValue: 'text' } })

    for (const mode of ['voice', 'text', 'form'] as const) {
      await wrapper.find(`[data-test="mode-${mode}"]`).trigger('click')
      expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([mode])
      expect(localStorage.getItem('neurofit.responseMode')).toBe(mode)
    }
  })

  it('T-HU046-01 starts with the way used last time', async () => {
    localStorage.setItem('neurofit.responseMode', 'voice')
    const wrapper = await mountSuspended(ResponseModePicker, { props: { modelValue: 'text' } })

    expect(wrapper.emitted('update:modelValue')).toEqual([['voice']])
  })
})
