import React from 'react';
import CanvasComponent from './canvas';
import '../css/main.css';
import LoadingComponent from './loading';

export default class MainComponent extends React.Component {
	constructor(props) {
		super(props);
		this.state = { 
			pageKey: 'canvas', 
			loading: true 
		};
		this.canvasRef = React.createRef();
	}

	componentDidMount() {
		console.log('🎬 MainComponent mounted');
		
		const { selectedTooth, initialTreatmentKey } = this.props;
		if (selectedTooth) {
			console.log('📍 Initial selected tooth:', selectedTooth);
		}
		if (initialTreatmentKey) {
			console.log('💊 Initial treatment key:', initialTreatmentKey);
		}
	}

	componentDidUpdate(prevProps, prevState) {
		if (prevProps.selectedTooth !== this.props.selectedTooth) {
			console.log('🔄 Selected tooth changed:', this.props.selectedTooth);
		}
		if (prevProps.initialTreatmentKey !== this.props.initialTreatmentKey) {
			console.log('🔄 Treatment key changed:', this.props.initialTreatmentKey);
		}
	}

	componentWillUnmount() {
		console.log('🔚 MainComponent unmounting');
	}

	onLogoClick = () => {
		this.setState({ pageKey: 'canvas' });
	};

	completedLoad = () => {
		console.log('✅ Main: completedLoad çağrıldı');
		this.setState({ loading: false });
	}

	// ✨ YENİ: Hem diş numarası hem tedavi anahtarı alıyor
	handleToothSelect = (toothNumber, treatmentKey) => {
		console.log('🦷 Main: handleToothSelect -', { toothNumber, treatmentKey });
		const { onToothSelect } = this.props;
		
		if (onToothSelect) {
			// Parent'a hem diş numarasını hem tedavi anahtarını gönder
			onToothSelect(toothNumber, treatmentKey || 'base');
		}
	}

	render() {
		const { pageKey, loading } = this.state;
		const { initialTreatmentKey, selectedTooth } = this.props;

		return (
			<div style={{ width: '100%', height: '100%', position: 'relative' }}>
				<CanvasComponent
					ref={this.canvasRef}
					pageKey={pageKey}
					onLogoClick={this.onLogoClick}
					completedLoad={this.completedLoad}
					onToothSelect={this.handleToothSelect}
					initialTreatmentKey={initialTreatmentKey}
					selectedTooth={selectedTooth}
				/>
				<LoadingComponent
					loading={loading}
				/>
			</div>
		);
	}
}