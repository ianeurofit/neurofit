import { loadAiSettings } from '../utils/llm/loadSettings'
import { publicAiInfo } from '#shared/utils/aiSettings'

/** HU045 CA-07: provider and retention in force, for the public privacy policy. Nothing else. */
export default defineEventHandler(async event => ({ info: publicAiInfo(await loadAiSettings(event)) }))
