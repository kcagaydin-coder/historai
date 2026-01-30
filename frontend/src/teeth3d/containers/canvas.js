import React from 'react';
import { gsap } from "gsap";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

import glbTeeth from "../model/teeth.glb";
import hdrEnv from "../image/env_source.hdr";
import '../css/canvas.css';

const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const widthSide = 0, camDis = 25, animationTime = 1;


export default class CanvasComponent extends React.Component {
	constructor(props) {
		super(props);
		const { pageKey, readOnly = false, highlightedTeeth = [], treatmentData = {} } = props;
		this.state = {
			pageKey,
			selToothName: null,
			Base: true,
			BracerBase: false,
			CrownBase: false,
			Filling: false,
			ImplantTop: false,
			Veneer: false,
			RootCanal: false,
			viewMode: "open",
			jawSelection: "all",
			readOnly,
			highlightedTeeth,
			treatmentData
		};
		this.container = React.createRef();
		this.mouseDownPos = {x:0, y:0};
		this.toothArr = [];
		this.meshArr = [];
		this.wireArr = [];
		
		this.upperTeeth = ['11','12','13','14','15','16','17','18','21','22','23','24','25','26','27','28'];
		this.lowerTeeth = ['31','32','33','34','35','36','37','38','41','42','43','44','45','46','47','48'];
	}

	componentDidMount() {
		window.addEventListener("resize", this.onWindowResize);

		// Container'ın boyutlarını kontrol et
		if (!this.container.current) {
			console.error('❌ Container ref bulunamadı');
			return;
		}

		// Container'a boyut ver
		const containerElement = this.container.current;
		
		// Eğer container'ın boyutu yoksa, parent'tan al veya default ver
		let width = containerElement.clientWidth - widthSide;
		let height = containerElement.clientHeight;
		
		console.log('📐 İlk boyutlar - Width:', width, 'Height:', height);
		
		// Eğer boyut 0 ise, bir süre bekle ve tekrar dene
		if (width === 0 || height === 0) {
			console.warn('⚠️ Container boyutu 0, bekleniyor...');
			setTimeout(() => {
				this.initializeScene();
			}, 100);
		} else {
			this.initializeScene();
		}
	}

	initializeScene = () => {
		if (!this.container.current) return;
		
		const width = this.container.current.clientWidth - widthSide || 1470;
		const height = this.container.current.clientHeight || 920;
		
		console.log('📐 Scene başlatılıyor - Width:', width, 'Height:', height);
		
		this.scene = new THREE.Scene();

		this.renderer = new THREE.WebGLRenderer({ antialias: true });
		this.renderer.setClearColor(0x413E42);
		this.renderer.setSize(width, height);

		this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
		this.renderer.toneMappingExposure = 1.2;
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;
		this.renderer.physicallyCorrectLights = true;

		const container = this.renderer.domElement;
		this.domElement = container;
		this.container.current.appendChild(container);

		this.camera = new THREE.PerspectiveCamera(75, width / height, camDis/100, camDis * 10);
		this.camera.position.set(0, 0, camDis * 1.3);

		this.controls = new OrbitControls(this.camera, container);
		this.controls.maxDistance = camDis * 4;
		this.controls.minDistance = camDis / 3;
		this.controls.enablePan = false;
		this.controls.enableDamping = true;
		this.controls.dampingFactor = 0.08;

		const fogNear = this.controls.maxDistance;
		const fogFar = this.controls.maxDistance * 2;
		this.scene.fog = new THREE.Fog(0xffffff, fogNear, fogFar);

		const lightAmbient = new THREE.AmbientLight(0xFFFFFF, 0.2);
		this.directLight = new THREE.DirectionalLight(0xffffff, 1.5);
		this.directLight.position.set(0, 0, 1);
		this.scene.add(lightAmbient, this.directLight);

		this.totalGroup = new THREE.Group();
		this.scene.add(this.totalGroup);

		this.loadTeethModel();

		window.addEventListener("resize", e=> {this.onWindowResize()}, false);
		
		if (!this.state.readOnly) {
			container.addEventListener('pointerdown', (e) => this.controlMouseDown(e));
			container.addEventListener("pointermove", (e) => this.controlMouseMove(e));
			container.addEventListener("pointerup", (e) => this.controlMouseUp(e));
		}
		
		this.animate();
	}

	componentDidUpdate(prevProps) {
		["pageKey", "readOnly", "highlightedTeeth", "treatmentData"].forEach(stateKey => {
			if (JSON.stringify(prevProps[stateKey]) !== JSON.stringify(this.props[stateKey])) {
				this.setState({ [stateKey]: this.props[stateKey] }, () => {
					if ((stateKey === "highlightedTeeth" || stateKey === "treatmentData") && this.toothArr.length > 0) {
						this.updateTreatmentVisuals();
					}
				});
			}
		});
	}

	componentWillUnmount() {
		window.removeEventListener("resize", this.onWindowResize);

		if (this.domElement) {
			this.domElement.removeEventListener('pointerdown', this.controlMouseDown);
			this.domElement.removeEventListener('pointermove', this.controlMouseMove);
			this.domElement.removeEventListener('pointerup', this.controlMouseUp);
		}
	}

	controlMouseDown = (e) => {
		this.mouseDownPos = {x:e.clientX, y:e.clientY};
	}

	controlMouseMove = (e) => {
		if (!this.mouseDownPos) return;
		this.mouseDownPos = {x:e.clientX, y:e.clientY};
	}

	controlMouseUp = (e) => {
		const mouseDis = getDis(this.mouseDownPos, {x:e.clientX, y:e.clientY});
		if (mouseDis > 10 || this.state.viewMode === "close") return;
		const interObj = this.getIntersects(e);
		if (interObj) {
			this.onClickTooth(interObj.toothName);
		} else {
			this.onClickTooth(null);
		}
	}

	loadTeethModel = () => {
		const gltfLoader = new GLTFLoader();
		
		const dracoLoader = new DRACOLoader();
		dracoLoader.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
		gltfLoader.setDRACOLoader(dracoLoader);
	
		gltfLoader.load(glbTeeth, (gltf) => {
			const model = gltf.scene;
			model.position.set(-3, -8, -15);
	
			const box = new THREE.Box3().setFromObject(model);
			const size = box.getSize(new THREE.Vector3());
			const scl = camDis / size.y * 0.4;
			model.scale.setScalar(scl);
	
			this.teethModel = model;
			this.totalGroup.add(this.teethModel);
			this.completedLoad();
			
			// Başlangıçta tüm dişlerin Base'ini göster
			console.log('🦷 Model yüklendi, toplam diş sayısı:', this.toothArr.length);
	
			model.children.forEach(part => {
				part.children.forEach(tooth => {
					const toothName = tooth.name;
					if (toothName.includes("TeethWire")) {
						tooth.visible = false;
						this.wireArr.push(tooth);
						return;
					}
					const selAnimationInfo = gltf.animations.find(clip => clip.name === toothName);
					const {position, rotation} = tooth;
					tooth.oldInfo = {
						pos:{x:position.x, y:position.y, z:position.z},
						rot:{x:rotation.x, y:rotation.y, z:rotation.z},
					}
					const posInfo = selAnimationInfo.tracks[0].values;
					const quaInfo = selAnimationInfo.tracks[1].values;
					tooth.targetPos = {x:posInfo[0], y:posInfo[1], z:posInfo[2]};
	
					const q = new THREE.Quaternion(quaInfo[0], quaInfo[1], quaInfo[2], quaInfo[3]);
					const euler = new THREE.Euler();
					euler.setFromQuaternion(q, 'XYZ');
					tooth.rotation.copy(euler);
	
					tooth.scale.set(1, 1, 1);
					tooth.position.set(tooth.targetPos.x, tooth.targetPos.y, tooth.targetPos.z);
					tooth.newInfo = {
						pos:{x:tooth.position.x, y:tooth.position.y, z:tooth.position.z},
						rot:{x:tooth.rotation.x, y:tooth.rotation.y, z:tooth.rotation.z},
					}
					if (toothName.includes("_43") || toothName.includes("_48")) {
						tooth.newInfo.rot.x += Math.PI * 2;
					}
					tooth.children.forEach(child => {
						if (child.isMesh) {
							child.material.side = 2;
							child.toothName = toothName;
							this.meshArr.push(child);
							if (child.name.includes("_ImplantBase")) {
								child.name = child.name.replace('_ImplantBase', '_ImplantTop');
							}
							// Başlangıçta tüm children gizli, sadece Base görünür
							child.visible = false;
						}
	
						if (child.name.includes("_Base")) {
							child.material.metalness = 0.3;
						} else if (child.name.includes("_BracerBase")) {
							child.material.metalness = 0.9;
						} else if (child.name.includes("_CrownBase")) {
							child.material = child.material.clone();
							child.material.emissive.set(0x0A0A0A);
							child.material.needsUpdate = true;
							child.children[0].material = child.children[0].material.clone();
							child.children[0].material.transparent = true;
							child.children[0].material.opacity = 0.35;
							child.children[0].material.side = 0;
						} else if (child.name.includes("_Filling")) {
							child.material.envMap = null;
							child.material.roughness = 1;
							child.material.emissive.set(0xFFFFFF);
						} else if (child.name.includes("RootCanal")) {
							child.material = child.material.clone();
							child.material.transparent = true;
							child.material.opacity = 0.4;
							child.material.side = 0;
							child.material.needsUpdate = true;
							child.children[0].material = child.children[0].material.clone();
							child.children[0].material.color.setHex(0xFF0000);
							child.children[0].material.needsUpdate = true;
						}
						child.material.needsUpdate = true;
					});
	
					if (tooth.name === "Tooth_48_Position") {
						var implantTopChild;
						tooth.children.forEach(child => {
							if (child.name==="Tooth_48_CrownBase") {
								implantTopChild = child.children.find(subChild=>subChild.name === "Tooth_48_ImplantTop");
								implantTopChild.updateMatrixWorld();
								child.remove(implantTopChild);
							}
						});
						if (implantTopChild) {
							tooth.children.forEach(child => {
								if (child.name==="Tooth_48_ImplantTop") {
									implantTopChild.rotation.set(1.5, -0.1, 3.7);
									implantTopChild.position.set(0.0003, 0.001,-0.0004);
									child.add(implantTopChild);
								}
							});
						}
					}
					tooth.position.set(tooth.oldInfo.pos.x, tooth.oldInfo.pos.y, tooth.oldInfo.pos.z);
					tooth.rotation.set(tooth.oldInfo.rot.x, tooth.oldInfo.rot.y, tooth.oldInfo.rot.z);
					tooth.scale.set(0.5, 0.5, 0.5);
					this.toothArr.push(tooth);
				});
			});

			// Vurgulanan dişleri işaretle ve tedavi tiplerini göster
			this.updateTreatmentVisuals();
	
		}, undefined, (error) => {
			console.error('Error loading GLB:', error);
			this.teethModel = null;
		});
	}

	// Tedavi tipine göre dişleri görselleştir
	updateTreatmentVisuals = () => {
		const { treatmentData, selToothName } = this.state;

		// Kritik tedavi tipleri: varsa Base gösterilmeyecek
		const criticalSet = new Set(['RootCanal', 'ImplantTop', 'CrownBase']);

		// Her dişi gez
		this.toothArr.forEach(tooth => {
			const toothTreatmentsRaw = treatmentData[tooth.name]; // or undefined
			const toothTreatments = Array.isArray(toothTreatmentsRaw) ? toothTreatmentsRaw.map(t => this.normalizeTreatmentType(t)) : [];

			// normalize edilmiş tedaviler arasında kritik varsa
			const hasCritical = toothTreatments.some(t => criticalSet.has(t));

			// Eğer tedavi yoksa sadece Base göster (eski davranış)
			if (!toothTreatments || toothTreatments.length === 0) {
				tooth.children.forEach(child => {
					if (!child.isMesh) return;
					child.visible = child.name.includes("_Base");
				});
				return;
			}

			// Tedavi varsa; Base görünürlüğü: kritik varsa HİÇ gösterme, değilse Base göster
			tooth.children.forEach(child => {
				if (!child.isMesh) return;

				// default hidden
				let shouldBeVisible = false;

				// Eğer child Base ise, sadece kritik yoksa görünür olsun
				if (child.name.includes("_Base")) {
					shouldBeVisible = !hasCritical;
				}

				// Diğer subparçalar normalized tedavi tiplerine göre gösterilsin
				toothTreatments.forEach(treatmentType => {
					// Bazı tedavi isimleri modeldeki isimlerle birebir eşleşmeli (ör: ImplantTop, Filling, BracerBase, CrownBase, RootCanal, Veneer)
					if (child.name.includes(`_${treatmentType}`)) {
						shouldBeVisible = true;
					}
				});

				child.visible = shouldBeVisible;
			});
		});

		// (Opsiyonel) Eğer seçili bir diş varsa, seçili dişte kritik tedavi var mı bilgisini state'e koyup checkbox'u disable edebiliriz
		let selHasCritical = false;
		if (selToothName) {
			const selTreatRaw = treatmentData[selToothName];
			const selTreat = Array.isArray(selTreatRaw) ? selTreatRaw.map(t => this.normalizeTreatmentType(t)) : [];
			selHasCritical = selTreat.some(t => criticalSet.has(t));
		}
		this.setState({ selToothHasCritical: selHasCritical }); // render'da checkbox'a bağla
	}


	// Tedavi tipini normalize et
	normalizeTreatmentType = (treatmentType) => {
		console.log('🔍 Gelen tedavi tipi:', treatmentType);
		
		const typeMap = {
			'Kanal Tedavisi': 'RootCanal',
			'Dolgu': 'Filling',
			'İmplant': 'ImplantTop',
			'Beyazlatma': 'Veneer',
			'Protez': 'CrownBase',
			'Ortodonti': 'BracerBase',
			'Bracer Base': 'BracerBase',
			'Crown Base': 'CrownBase',
			'Root Canal': 'RootCanal',
			'Filling': 'Filling',
			'ImplantTop': 'ImplantTop',
			'Veneer': 'Veneer',
			'RootCanal': 'RootCanal',
			'BracerBase': 'BracerBase',
			'CrownBase': 'CrownBase',
			'Base': 'Base'
		};
		
		const normalized = typeMap[treatmentType] || treatmentType;
		console.log('✅ Normalize edilmiş tip:', normalized);
		return normalized;
	}

	getIntersects = (e) => {
		const rect = this.renderer.domElement.getBoundingClientRect();
		mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
		mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
		raycaster.setFromCamera(mouse, this.camera);

		const intersectionArr = raycaster.intersectObjects(this.meshArr);
		if (intersectionArr.length > 0) {
			return intersectionArr[0].object;
		}
		return null;
	}

	onClickTooth = (newToothName) => {
		if (this.state.readOnly) return; // Salt okunur modda tıklama yapma
		
		const {selToothName} = this.state;
		var oldToothName = selToothName;
		if (oldToothName !== newToothName) {
			if (oldToothName) {
				const oldTooth = this.toothArr.find(tooth => tooth.name === oldToothName);
				const {pos, rot} = oldTooth.oldInfo;
				setGsapObject(oldTooth, "position", pos, animationTime);
				setGsapObject(oldTooth, "rotation", rot, animationTime);
				setGsapObject(oldTooth, "scale", {x:0.5, y:0.5, z:0.5}, animationTime);
			}
			if (newToothName) {
				const newTooth = this.toothArr.find(tooth => tooth.name === newToothName);
				const {pos} = newTooth.newInfo;

				const targetPos = {x: 0.003874, y: 0.038719, z: pos.z};
				setGsapObject(newTooth, "position", targetPos, animationTime);
				setGsapObject(newTooth, "scale", {x:2, y:2, z:2}, animationTime);
			}
		}
		this.setState({
			selToothName: newToothName,
		});
	}

	updateTeethVisibility = () => {
		const { jawSelection } = this.state;
		
		this.toothArr.forEach(tooth => {
			const toothNumber = tooth.name.split('_')[1];
			
			if (jawSelection === "all") {
				tooth.visible = true;
			} else if (jawSelection === "upper") {
				tooth.visible = this.upperTeeth.includes(toothNumber);
			} else if (jawSelection === "lower") {
				tooth.visible = this.lowerTeeth.includes(toothNumber);
			} else if (jawSelection === "single") {
				tooth.visible = true;
			}
		});
	}

	onChangeJawSelection = (e) => {
		const jawSelection = e.target.value;
		this.setState({ 
			jawSelection,
			selToothName: null
		}, () => {
			const {selToothName} = this.state;
			if (selToothName) {
				const oldTooth = this.toothArr.find(tooth => tooth.name === selToothName);
				if (oldTooth) {
					const {pos, rot} = oldTooth.oldInfo;
					setGsapObject(oldTooth, "position", pos, animationTime);
					setGsapObject(oldTooth, "rotation", rot, animationTime);
					setGsapObject(oldTooth, "scale", {x:0.5, y:0.5, z:0.5}, animationTime);
				}
			}
			
			this.updateTeethVisibility();
		});
	}

	getActiveTreatmentKey = () => {
		const { Base, BracerBase, CrownBase, Filling, ImplantTop, Veneer, RootCanal } = this.state;
		
		if (BracerBase) return 'Bracer Base';
		if (CrownBase) return 'Crown Base';
		if (Filling) return 'Filling';
		if (ImplantTop) return 'ImplantTop';
		if (Veneer) return 'Veneer';
		if (RootCanal) return 'RootCanal';
		if (Base) return 'Base';
		
		return 'Base';
	}

	handleConfirmSelection = () => {
		const { selToothName, jawSelection } = this.state;
		const activeTreatmentKey = this.getActiveTreatmentKey();
		
		let teethToTreat = [];
		
		if (jawSelection === "single") {
			if (!selToothName) {
				console.warn('⚠️ Hiç diş seçilmedi!');
				return;
			}
			const toothNumber = selToothName.split('_')[1];
			teethToTreat = [toothNumber];
			
		} else if (jawSelection === "upper") {
			teethToTreat = [...this.upperTeeth];
			
		} else if (jawSelection === "lower") {
			teethToTreat = [...this.lowerTeeth];
			
		} else if (jawSelection === "all") {
			teethToTreat = [...this.upperTeeth, ...this.lowerTeeth];
		}

		console.log('✅ Seçim Onaylandı:', {
			jawSelection,
			selectedTooth: selToothName,
			teethToTreat,
			treatmentKey: activeTreatmentKey
		});

		if (this.props.onToothSelect) {
			this.props.onToothSelect(teethToTreat, activeTreatmentKey, jawSelection);
		}
	}

	onChangeSubPart = (e, subPart) => {
		const checked = e.target.checked;
		this.setState({
			[subPart]: checked
		}, () => {
			this.toothArr.forEach(tooth => {
				tooth.children.forEach(child => {
					if (child.name.includes("_"+subPart)) {
						child.visible = checked;
					}
				});
			});
		});
	}

	completedLoad = () => {
		this.props.completedLoad();
		const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
		pmremGenerator.compileEquirectangularShader();

		new HDRLoader()
			.load(hdrEnv, (hdrTexture) => {
				const envMap = pmremGenerator.fromEquirectangular(hdrTexture).texture;
				this.scene.environment = envMap;
				hdrTexture.dispose();
				pmremGenerator.dispose();

				this.scene.traverse(obj => {
					if (obj.isMesh && obj.material) {
						const apply = (mat) => {
							if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
								mat.envMapIntensity = mat.envMapIntensity ?? 1.0;
								mat.needsUpdate = true;
							}
						};
						if (Array.isArray(obj.material)) obj.material.forEach(apply);
						else apply(obj.material);
					}
				});
			}, undefined, (err) => {
				console.error('HDR load error', err);
				pmremGenerator.dispose();
			});
	}

	setViewMode = (viewMode) => {
		this.setState({ viewMode, Base:true, BracerBase:false, CrownBase:false, Filling:false, ImplantTop:false, Veneer:false, RootCanal:false });
		this.toothArr.forEach(tooth => {
			tooth.children.forEach(child => {
				child.visible = child.name.includes("_Base");
			});
			const targetInfo = viewMode === "open"?tooth.oldInfo:tooth.newInfo;
			const targetScl = viewMode === "open"?0.5:1;
			setGsapObject(tooth, "position", targetInfo.pos, animationTime);
			setGsapObject(tooth, "rotation", targetInfo.rot, animationTime);
			setGsapObject(tooth, "scale", {x:targetScl, y:targetScl, z:targetScl}, animationTime);
		});
	}

	onWindowResize = () => {
		if (!this.container || !this.container.current) {
			console.warn("⛔ Resize sırasında container yok, işlem durduruldu");
			return;
		}

		const width = this.container.current.clientWidth - widthSide;
		const height = this.container.current.clientHeight;
		this.renderer.setSize(width, height);
		this.camera.aspect = width / height;
		this.camera.updateProjectionMatrix();
	};

	animate = () => {
		if (this.renderer) this.renderer.render(this.scene, this.camera);
		if (this.controls) this.controls.update();
		requestAnimationFrame(this.animate);
	};

	render() {
		const {pageKey, viewMode, selToothName, Base, BracerBase, CrownBase, Filling, ImplantTop, Veneer, RootCanal, jawSelection, readOnly} = this.state;
		
		return (
			<div className={`page-wrapper ${pageKey==="canvas"?"active":""}`}>
				<div className='container' ref={this.container}></div>
				
				{!readOnly && (
					<div className='setting'>
						<div className='set-title'>View mode</div>
						<div className='set-item'>
							<select onChange={e => { this.setViewMode(e.target.value); }} value={viewMode}>
								<option value="open">Seperate</option>
								<option value="close">Jar</option>
							</select>
						</div>

						<div className='set-title'>Jaw Selection</div>
						<div className='set-item'>
							<select onChange={this.onChangeJawSelection} value={jawSelection}>
								<option value="all">Tüm Dişler</option>
								<option value="upper">Üst Çene</option>
								<option value="lower">Alt Çene</option>
								<option value="single">Tek Diş</option>
							</select>
						</div>

						<div className={`set-item ${viewMode==="close" || selToothName?"":"hide"}`}>
							<label className='label'>Base</label>
							<input type='checkbox' checked={Base} onChange={(e)=>this.onChangeSubPart(e, "Base")}></input>
						</div>
						<div className={`set-item ${viewMode==="close" || selToothName?"":"hide"}`}>
							<label className='label'>Bracer Base</label>
							<input type='checkbox' checked={BracerBase} onChange={(e)=>this.onChangeSubPart(e, "BracerBase")}></input>
						</div>
						<div className={`set-item ${viewMode==="close" || selToothName?"":"hide"}`}>
							<label className='label'>Crown Base</label>
							<input type='checkbox' checked={CrownBase} onChange={(e)=>this.onChangeSubPart(e, "CrownBase")}></input>
						</div>
						<div className={`set-item ${viewMode==="close" || selToothName?"":"hide"}`}>
							<label className='label'>Filling</label>
							<input type='checkbox' checked={Filling} onChange={(e)=>this.onChangeSubPart(e, "Filling")}></input>
						</div>
						<div className={`set-item ${viewMode==="close" || selToothName?"":"hide"}`}>
							<label className='label'>ImplantTop</label>
							<input type='checkbox' checked={ImplantTop} onChange={(e)=>this.onChangeSubPart(e, "ImplantTop")}></input>
						</div>
						<div className={`set-item ${viewMode==="close" || selToothName?"":"hide"}`}>
							<label className='label'>Veneer</label>
							<input type='checkbox' checked={Veneer} onChange={(e)=>this.onChangeSubPart(e, "Veneer")}></input>
						</div>
						<div className={`set-item ${viewMode==="close" || selToothName?"":"hide"}`}>
							<label className='label'>RootCanal</label>
							<input type='checkbox' checked={RootCanal} onChange={(e)=>this.onChangeSubPart(e, "RootCanal")}></input>
						</div>

						<div className='set-title'>
							{jawSelection === "single" ? (
								selToothName ? `Seçili Diş: ${selToothName.split('_')[1]}` : "Bir diş seçin"
							) : jawSelection === "upper" ? (
								`Üst Çene (${this.upperTeeth.length} diş)`
							) : jawSelection === "lower" ? (
								`Alt Çene (${this.lowerTeeth.length} diş)`
							) : jawSelection === "all" ? (
								`Tüm Dişler (${this.upperTeeth.length + this.lowerTeeth.length} diş)`
							) : ""}
						</div>

						{(selToothName || jawSelection !== "single") && (
							<div className='set-item'>
								<button 
									className='confirm-button'
									onClick={this.handleConfirmSelection}
								>
									✓ Seçimi Onayla
								</button>
							</div>
						)}
					</div>
				)}
			</div>
		);
	}
}

function setGsapObject(object, property, target, duration, other) {
	gsap.to(object[property], {
		x: target.x, y: target.y, z: target.z,
		duration: duration,
		onUpdate: () => {
			if (other === "camera") {
				object.lookAt(0, 0, 0);
			}
		}
	});
}

function getDis(pos0, pos1) {
	return Math.sqrt(
		Math.pow(pos1.x - pos0.x, 2) +
		Math.pow(pos1.y - pos0.y, 2)
	);
}