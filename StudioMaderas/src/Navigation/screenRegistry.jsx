import Home from '../Screens/Homepage/Home'
import ConfigurationScreen from '../Screens/Configuration/ConfigurationScreen'
import LaboratorioScreen from '../Screens/Laboratorio/LaboratorioScreen'
import RestrictedLaboratorioScreen from '../Screens/RestrictedLaboratorio/RestrictedLaboratorioScreen'
import MisDisenos from '../Screens/MisDisenos/MisDisenos'

const screenRegistry = {
  home: Home,
  config: ConfigurationScreen,
  laboratorio: LaboratorioScreen,
  'lab-editor': RestrictedLaboratorioScreen,
  'mis-disenos': MisDisenos,
}

export default screenRegistry
