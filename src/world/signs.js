import {canada} from './world-registry.js'
import {kits as reference} from '../sign-kits.js'
import {kits as highway} from '../sign-kits-ca.js'
export const kits=canada?highway:reference
