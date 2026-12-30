import modelDocument from '../../docs/modelo-test-1.json'
import { parseScoringModel } from '../../shared/utils/scoringModel'
import { TEST_1_CODE } from '../../shared/utils/test1'

/** HU022: the model in force is the document of the repository, bundled with the server. */
export const test1ScoringModel = parseScoringModel(modelDocument)

export const hasScoringModel = (testCode: string) => testCode === TEST_1_CODE
