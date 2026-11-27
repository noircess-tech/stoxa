import { planCatalogue } from './plan.catalog.js'

/**
 * The catalogue is static, so this only exists to keep the module shape
 * consistent with the others and to give the controller one call site if the
 * plans ever move into the database.
 *
 * A fresh copy is returned each time so a caller cannot mutate the shared
 * module state.
 */
export function listPlans() {
  return planCatalogue.map((plan) => ({ ...plan, moduleCodes: [...plan.moduleCodes] }))
}
