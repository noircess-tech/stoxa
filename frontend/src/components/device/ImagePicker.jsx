import CameraCapture from './CameraCapture.jsx'
export default function ImagePicker({onSelect}){return <CameraCapture gallery onCapture={onSelect}/>}
