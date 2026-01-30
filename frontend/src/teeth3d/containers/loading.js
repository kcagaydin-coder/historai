import React from 'react';
import '../css/loading.css';

export default class LoadingComponent extends React.Component {
	constructor(props) {
		super(props);
		const { loading } = props;
		this.state = { loading };
	}

	componentDidMount() {
	}
	
    componentDidUpdate(prevProps) {
        ["loading"].forEach(stateKey => {
            if (prevProps[stateKey] !== this.props[stateKey]) {
                this.setState({ [stateKey]: this.props[stateKey] }, () => {
				});
            }
        });
    }

	componentWillUnmount() {
		console.log("Component is about to unmount.");
	}

	render() {
		const {loading} = this.state;
		return (
			<div className={`page-wrapper loading-page ${loading?"active":""}`}>
                <div className="loading-spinner-container">
                    <div className="loading-spinner"></div>
                </div>
			</div>
		);
	}
}
