import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Map, { Layer, Source } from 'react-map-gl/mapbox';
import * as mapbox from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import projects from "../assets/projects_data.json";
import Autocomplete from './AutoComplete';

const mapboxAccessToken = "pk.eyJ1IjoiZGF1ZGk5NyIsImEiOiJjanJtY3B1bjYwZ3F2NGFvOXZ1a29iMmp6In0.9ZdvuGInodgDk7cv-KlujA";

const coverageColors = {
    "4G":"#CC6677",
    "3G":"#DDCC77",
    "2G":"#117733",
    "TV":"#44AA99",
    "AM":"#999933",
    "FM":"#882255"
}



export default function MapComponent({ isOpen, mapState, updateMapState, activeTab, boundaryMapping, boundaryMappingDist, activeCoverages, updateCoverage }) {
    const mapRef = useRef(null);
    
    const projectNames = useMemo(() => {
        return [
        ...new Set(projects.features.map(project => project.properties.layer)),
        'FBB_All_Approved',
        'FBB_50x50',
        'Radio_BC_50x50',
        'MBB_GF_50x50'
        ];
    }, []);

    const CoverageData = useMemo(() => ({
        "Mobile":{
            "2G":["2G_Prov", "2G_Dist", "2G_llg"],
            "3G":["3G_Prov", "3G_Dist", "3G_llg"],
            "4G":["4G_Prov", "4G_Dist", "4G_llg"],
        },
        "Broadcast":{
            "AM":["AM_Prov", "AM_Dist", "AM_llg"],
            "FM":["FM_Prov", "FM_Dist", "FM_llg"],
            "TV":["TV_Prov", "TV_Dist", "TV_llg"],
        }
    }), []);


    const [state, setState ] = useState({
        // ...mapState
        activeBoundary:'Prov',
        hoverInfo:null,
        clickedFeature:null,
        activeLevel:"province",
        districts:[],
        activeProvince:null,
        activeDistrict:null,
        activeCoverages:[...Object.keys(CoverageData[activeTab])],
        activeProjects:[...projectNames],
        showProjects:true
    });

    useEffect(()=> {
        if(mapRef.current) {
            const map = mapRef.current.getMap();
            map.resize();
        }
    }, [isOpen]);

    const handleCoverageChange = (e) => {
        const { name, checked } = e.target;
        let coverages = [...activeCoverages];

        if(checked) {
            coverages.push(name);
        } else {
            coverages = coverages.filter(el => el != name);
        }

        updateCoverage(coverages);
        setState(prevState => ({ ...prevState, activeCoverages:coverages }));
    }

    const onHover = useCallback(event => {
        const feature = event.features && event.features[0];

        // console.log(feature);

        setState((prevState) => ({
            ...prevState,
            hoverInfo:{
                longitude: event.lngLat.lng,
                latitude: event.lngLat.lat,
                featureName:feature ? feature.properties.Name : null
            }
        }));

        updateMapState({
            ...mapState,  
            hoverInfo:{
                longitude: event.lngLat.lng,
                latitude: event.lngLat.lat,
                featureName:feature ? feature.properties.Name : null
            }
        })

    }, [mapState, updateMapState]);

    const createBoundary = ft  => {
        let coordinates = ft.geometry.coordinates;

        if(ft.geometry.type == "MultiPolygon") {
            coordinates = coordinates.flat(2);
        } else {
            coordinates = coordinates.flat(1);
        }
        // console.log(coordinates);

        const bbox = new mapbox.LngLatBounds(coordinates[0], coordinates[0]);
        coordinates.forEach(coord => {
            bbox.extend(coord);
        });

        return bbox;
    }

    const onClick = useCallback(event => {
        // console.log(event);
        const feature = event.features && event.features[0];
        // console.log(feature);

        if(!feature) {
            return;
        }

        // zoom to bounds
        let boundingBox = createBoundary(feature);
        // console.log(boundingBox);

        
        mapRef.current.fitBounds(boundingBox, { padding:40 });
        const name = feature.properties.Name;
        
        const isProvince = feature.layer.id.includes("province");
        const nextLayer =  isProvince ? "Dist" : "llg";

        setState(prevState => ({ 
            ...prevState, 
            activeLevel: isProvince ? "province" : "district",
            clickedFeature:feature,
            activeBoundary:isProvince ? "Prov" : "Dist",
            activeProvince: isProvince ? feature  : (state.activeProvince || null),
            activeDistrict: !isProvince ? (feature || state.activeDistrict) : null
        }));

        updateMapState({
            ...mapState,
            activeLevel: isProvince ? "province" : "district",
            clickedFeature:feature,
            activeBoundary:isProvince ? "Prov" : "Dist",
            activeProvince: isProvince ? feature  : (mapState.activeProvince || null),
            activeDistrict: !isProvince ? (feature || mapState.activeDistrict) : null
        })

        // filter coverage data by clicked province
        // display summary stats: population covered, area covered
        // show districts or llg
        // if district click add llg table (percentage covered: broad cast or mobile)
    }, [updateMapState, mapState, state]);

    const resetMap = (e) => {
        e.stopPropagation();

        const defaultState = {
            activeBoundary:'Prov',
            hoverInfo:null,
            clickedFeature:null,
            activeLevel:"province",
            districts:[],
            activeProvince:null,
            activeDistrict:null,
            activeCoverages:[...Object.keys(CoverageData[activeTab])],
            activeProjects:[...projectNames],
            showProjects:true
        }

        setState({...defaultState});
        updateMapState({...defaultState});

        mapRef.current.flyTo({ center:[144.22, -6.4], zoom:5.5})
    }

    const onChange = (e) => {
        const { value } = e.target;
        setState(prevState => ({ ...prevState, activeProjects: value == "View All" ? [...projectNames] : [value] }));
    }

    const toggleProjects = (e) => {
        console.log(e);
        const { checked } = e.target;
        setState(prevState => ({...prevState, showProjects:checked}))

    }

    const { activeBoundary, activeLevel, hoverInfo, activeProvince, activeDistrict, clickedFeature, showProjects } = state;
    // console.log(hoverInfo);
   
    const regions = {
        "llg":"Local Level Government Areas",
        "Dist":"District",
        "Prov":"Province"
    };

    const selectedCounty = (hoverInfo && hoverInfo.featureName) || '';
    const fillOpacity = useMemo(
        () => ['match', ['get', 'Name'], selectedCounty, 0.3, 0],
        [selectedCounty]
    );

    const projectsFilter = useMemo(() => {
        return state.activeProjects.length && !state.activeProjects.includes("View All") ? 
            ['in', 'layer', ...state.activeProjects] : 
            ["!=", "layer", ""];
    }, [state.activeProjects]);

    const project_colors = useMemo(() => {
        return projectColors(projectNames)
    }, [projectNames]);


    const filter = useMemo(() => {
        let fieldName = activeLevel == "province" ? 'PROVNAME' : "DISTNAME";
        // selectedCounty.replace(" Province", "")
        

        return clickedFeature ? 
            ["==", fieldName, (clickedFeature.properties["Name"] || "")] : 
            ["!=", fieldName, ""];
    }, [activeLevel, clickedFeature]);

    const districts = useMemo(() => {
        return activeProvince ? boundaryMapping[activeProvince.properties.Name]['Dist'] : [];
    }, [activeProvince, boundaryMapping]);

    const llgs = useMemo(() => {
        // console.log(activeDistrict, boundaryMappingDist);
        return activeDistrict ? boundaryMappingDist[activeDistrict.properties.Name]['llg'] : [];
    }, [activeDistrict, boundaryMappingDist]);

    // const provinceFilter = use
    
    const districtsFilter = useMemo(() => {
        return districts.length ? ['in', 'Name', ...districts] : ["!=", "Name", ""]
    }, [districts]);

    // console.log(llgs);
    const llgFilter = useMemo(() => {
        return llgs.length ? ['in', 'Name', ...llgs] : ["!=", "Name", ""]
    }, [llgs]);

    useEffect(() => {
        if(mapRef.current) {
            if(!mapRef.current.loaded()) return;

            if(mapRef.current.getLayer("district-layer-line")) {
                mapRef.current.moveLayer("district-layer");
                mapRef.current.moveLayer("district-layer-line");
            }
            
            if(!mapRef.current.getLayer("llg-layer")) return;

            mapRef.current.moveLayer("llg-layer");
            mapRef.current.moveLayer("llg-layer-line");

            mapRef.current.moveLayer("labels");

        }
    }, [filter, clickedFeature, districtsFilter, activeLevel ])

    return (
        <div className='h-full w-full relative'>

            <div className="absolute z-4 p-2 rounded-lg top-40 left-0 m-4 bg-white text-black shadow-md hidden">
                {activeDistrict ? activeDistrict.properties.Name : ""}

                <p>{activeProvince ? activeProvince.properties.Name : ""}</p>
                
            </div>

            <div className="absolute z-4 rounded-lg top-0 right-24 m-4">
                <button className="p-2 bg-white text-black shadow-md rounded-lg" onClick={resetMap}>
                    Reset Map
                </button>
            </div>
           

            <div className="search-control absolute z-8 p-2 rounded-lg top-0 left-0 m-4 bg-white shadow-md border-1 border-[#ddd]">
                <input 
                    type="text" 
                    className='hidden border-2 px-1 border-[#ddd] text-black rounded-md focus:outline-none focus:ring-1 focus:ring-gray-600' 
                    placeholder='Search province, district or llg...'
                />

                <Autocomplete 
                    itemClassName='z-'
                    onSelect={(data, query) => {
                        console.log(data, query);
                        // let bbox = createBoundary(data);
                        // mapRef.current.fitBounds(bbox, { padding:40 });
                        // set search text
                        // setQuery(query);
                        // set selected province or district or llg
                        let isProvince = data.matchType == "Province";
                        let isDistrict = data.matchType == "District";
                        let isLlg = data.matchType == "LLG";

                        const map = mapRef.current.getMap();
                        if(isProvince || isDistrict) {
                            let feature = { properties:{ Name: data[isProvince ? "Province" : "District"] } };
                            const { x, y} = data;
                            map.flyTo({ center:[x,y], zoom: isDistrict ? 8.5: 6.5});

                            setState(prevState => ({ 
                                ...prevState, 
                                activeLevel: isProvince ? "province" : "district",
                                clickedFeature:feature,
                                activeBoundary:isProvince ? "Prov" : "Dist",
                                activeProvince: { properties:{ Name: data.Province }},
                                activeDistrict: { properties:{ Name: data.District }}
                            }));

                            updateMapState({
                                ...mapState,
                                activeLevel: isProvince ? "province" : "district",
                                clickedFeature:feature,
                                activeBoundary:isProvince ? "Prov" : "Dist",
                                activeProvince: { properties:{ Name: data.Province }},
                                activeDistrict: { properties:{ Name: data.District }}
                            })
                        } else {
                            const { x, y} = data;
                            map.flyTo({ center:[x,y], zoom:9.5});

                            setState(prevState => ({
                                ...prevState,
                                activeLevel: "district",
                                clickedFeature:{ properties:{ Name: data.District }},
                                activeBoundary:"Dist",
                                activeProvince: { properties:{ Name: data.Province }},
                                activeDistrict: { properties:{ Name: data.District }}
                            }));

                            updateMapState({
                                ...mapState,
                                activeLevel: "district",
                                clickedFeature:{ properties:{ Name: data.District }   },
                                activeBoundary:"Dist",
                                activeProvince: { properties:{ Name: data.Province }},
                                activeDistrict: { properties:{ Name: data.District }}
                            });


                        }



                        // let bbox = createBoundary(data);
                        // mapRef.current.fitBounds(bbox, { padding:40 });
                        // setState(prevState => ({
                        //     ...prevState,
                        //     activeLevel: isProvince ? "province" : isDistrict ? "district" : "llg",
                        //     clickedFeature:data,
                        //     activeBoundary:isProvince ? "Prov" : isDistrict ? "Dist" : "llg",
                        //     activeProvince: isProvince ? data  : (isDistrict ? boundaryMapping[data.District] ? boundaryMapping[data.District]['Prov'] : null : (isLlg && boundaryMappingDist[data.LLG] ? boundaryMappingDist[data.LLG]['Prov'] : null)),
                        //     activeDistrict: isDistrict ? data : (isLlg && boundaryMappingDist[data.LLG] ? boundaryMappingDist[data.LLG]['Dist'] : null)
                        // }));

                        // zoom to llg or dist or province
                    }}
                    renderItem={(item) => {
                        return (<div key={item.LLG} className='text-black'>
                            {item.matchType == "Province" ? item.Province : item.matchType == "LLG" ? item.LLG : item.District} {item.matchType}
                        </div>)
                    }}
                />
            </div>

            <div className="layer-control absolute z-4 p-4 rounded-lg top-18 left-0 m-4 bg-white shadow-md border-1 border-[#ddd]">

                {
                    Object.keys(regions).filter(boundary => boundary == activeBoundary).map(region => {
                        return (
                        <div className='' key={region}>
                            <div className="flex items-center mb-1 hidden" >
                                <input 
                                    id={region}
                                    type="radio" name="regions" value={region} 
                                    className="w-4 h-4 border-gray-300 focus:ring-2 focus:ring-blue-300 dark:focus:ring-blue-600" 
                                    checked={region == activeBoundary} 
                                    onChange={() => updateMapState({...mapState, activeBoundary:region})}
                                />

                                <label htmlFor={region} className="block ms-2  text-sm font-medium text-gray-900 ">
                                    {regions[region]}
                                </label>
                            </div>

                            <div className='text-black font-bold text-lg mb-2'>{activeTab} Coverage</div>

                            <div className="class">
                                { 
                                Object.keys(CoverageData[activeTab]).map((group,i) => {
                                    return (
                                        <div className="flex items-center mb-1" key={i}>
                                            <div className="flex item-center flex-1">
                                                <input 
                                                    id={group} 
                                                    type="checkbox" 
                                                    name={group}
                                                    value="" 
                                                    onChange={handleCoverageChange}
                                                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500"
                                                    checked={region == activeBoundary ? activeCoverages.includes(group) : false}
                                                />

                                                <label htmlFor={group} className="ms-2 text-sm font-medium text-gray-900 dark:text-gray-300">{group}</label>
                                            </div>
                                            <div className="w-4 h-4 rounded-full mx-4" style={{ backgroundColor: coverageColors[group]}}></div>
                                        </div>
                                    )
                                }) 
                                }
                            </div>
                        </div>
                        );
                    })
                }
                

                
                <div className="projects-list text-black mt-4 overflow-y-auto text-left">
                    <div className="flex">
                        <input type="checkbox" onClick={toggleProjects} checked={showProjects} id='projects'/>
                        <label htmlFor="projects" className='m-1'>Projects</label>
                    </div>

                    <select onChange={onChange} className="text-sm px-2 py-1 border border-gray-200 rounded-md focus:outline-none w-full">
                        <option value="View All">View All</option>
                        {   
                            projectNames.map((project, i) => (
                                <option key={i} value={project}>
                                    {project.split("_").join(" ")}
                                </option>                                
                            ))
                        }
                    </select>
                </div>
            </div>

            <Map
                mapboxAccessToken={mapboxAccessToken}
                initialViewState={{
                    latitude: -6.4,
                    longitude: 144.22,
                    zoom: 5.5
                }}
                style={{width: "100%", height: "100%"}}
                mapStyle="mapbox://styles/mapbox/light-v11"
                ref={mapRef}
                // 'district-layer'
                interactiveLayerIds={clickedFeature ? ['district-layer', 'province-layer'] : ['province-layer']}
                onMouseMove={onHover}
                onClick={onClick}
            >
                { showProjects && <Source type='geojson' data={projects} > 
                    <Layer 
                        type='circle'   
                        id="projects-layer" 
                        paint={{
                            'circle-radius':4,  
                            'circle-color': project_colors,
                            'circle-stroke-color':'#222',
                            'circle-stroke-width':1,
                            'circle-opacity':0.8
                        }} 
                        filter={projectsFilter}
                    />
                </Source> }

                { (!activeDistrict && activeProvince) && <Source 
                    id='names' 
                    type='geojson' 
                    data={ './district_centroids.geojson' }
                >
                    <LabelLayer source={'names'}
                     />
                </Source> }

                { activeDistrict && <Source 
                    id='names-llg' 
                    type='geojson' 
                    data={'./centroids_names.geojson' }
                >
                    <LabelLayer source='names-llg'
                     />
                </Source> }

                {
                    Object.keys(CoverageData[activeTab]).map(entry => {
                        let url = `./Coverage/${activeTab}/${entry}/${entry}_Prov.geojson`;
                        let llgUrl = `./Coverage/${activeTab}/${entry}/${entry}_llg.geojson`;
                        let distUrl = `./Coverage/${activeTab}/${entry}/${entry}_Dist.geojson`;

                        return (
                            <SourceLayer 
                                urls={[url, llgUrl, distUrl].filter(url => url.includes(activeBoundary))} 
                                filter={filter}
                                key={entry} 
                                id={entry} 
                                visible={activeCoverages.includes(entry)}
                                beforeId={activeDistrict ? "" : "district-layer-line"}
                            />
                        );
                    })
                }

                {/* boundary data */}
                <Source type='geojson' data="./provinces.geojson" >
                    <Layer 
                        type='fill' id="province-layer" 
                        paint={{ 'fill-color':'black', 'fill-opacity':fillOpacity }} 
                        filter={activeProvince ? ["!=", 'Name', activeProvince.properties.Name] : ["!=", "Name", ""]}
                        layer
                    />

                    <Layer type='line' id="province-layer-line" paint={{ 'line-color':'black', 'line-width':0.5 }} />
                </Source>

                { <Source type='geojson' data="./districts.geojson" >
                    <Layer 
                        type='fill' id="district-layer" 
                        paint={{ 'fill-color':'black', 'fill-opacity':fillOpacity }} 
                        filter={districtsFilter} 
                        layout={{ visibility: districts.length ? 'visible' : 'none'}}
                    /> 
                    <Layer 
                        type='line' 
                        id="district-layer-line" 
                        paint={{ 'line-color':'blue', 'line-width':1 }} 
                        layout={{ visibility: districts.length ? 'visible' : 'none'}}
                        filter={districtsFilter} 
                    />
                </Source> }

                { activeLevel == "district" && <Source type='geojson' data="./llg.geojson"> 
                    <Layer type='fill' id="llg-layer" paint={{ 'fill-color':'brown', 'fill-opacity':0 }} filter={llgFilter}/>
                    <Layer type='line' id="llg-layer-line" paint={{ 'line-color':'orange', 'line-width':1 }} filter={llgFilter}/>
                </Source> }
                
            
            </Map>
        </div>
    )
}

const LabelLayer = ({ source }) => {
    return (
        <Layer 
            type='symbol'
            id='labels'
            source={source}
            paint={{
                'text-color':'#000',
                'text-halo-width':1,
                'text-halo-color':'#ddd',
                'text-halo-blur':2
            }}
            layout={{
                'text-field': !source.includes("llg") ? ['get', 'DISTNAME'] : ['get', 'LLG'],
                'text-size':[
                    'interpolate',
                    ['linear'],
                    ['zoom'],
                    0,
                    1,
                    22,
                    30
                ]
            }}
        />
    )
}

const SourceLayer = ({ urls, id, visible, filter, beforeId }) => {   
    // console.log(id);

    // #88CCEE,
    // #CC6677,
    // #DDCC77,
    // #117733,
    // #332288,
    // #AA4499,
    // #44AA99,
    // #999933,
    // #882255,#661100,#6699CC,#888888
    // console.log(filter);
    // const coverageColors = {
    //     "4G":"#CC6677",
    //     "3G":"#DDCC77",
    //     "2G":"#117733",
    //     "TV":"#44AA99",
    //     "AM":"#999933",
    //     "FM":"#882255"
    // }

    return(
        <>
            {
                urls.map(url => {
                    let style = url.includes("Prov") ? {...provStyle} : url.includes("Dist") ? {...distStyle} : {...llgStyle};
                    style.paint = {
                        ...style.paint,
                        'fill-color':coverageColors[id],
                        "fill-opacity":1
                    }

                    style.layout = {
                        'visibility':visible ? 'visible' : 'none'
                    }

                    style.id = style.id + "-" + id;

                    return (<Source 
                        type="geojson" 
                        data={url}
                        key={url}
                        id={id}
                        
                    >  
                        <Layer type='fill' source={id} id={id + "-fill"} {...style}  filter={filter} beforeId={beforeId} />
                    </Source>)
                })
            }
        </>
    );
}

const projectColors = (projectNames) => {
    let colors = [
        '#5F4690', '#1D6996', '#38A6A5', '#0F8554', '#73AF48', '#EDAD08', 
        '#E17C05', '#CC503E', '#94346E', '#6F4070', '#994E95', '#666666',
        '#b15928'
    ];

    const colorsC = projectNames.reduce((a,b,i) => {
        a = [...a, b, colors[i]];

        return a;
    }, []);

    return [
        'match',
        ['get', 'layer'],
        ...colorsC,
        '#000'
    ]
}

const llgStyle = {
    id:'llg-fill',
    type:'fill',
    paint:{
        'fill-color':'blue',
        'fill-outline-color':'white',
        'fill-opacity':1
    }
}

const provStyle = {
    id:'llg-fill',
    type:'fill',
    paint:{
        'fill-color':'red',
        'fill-outline-color':'white',
        'fill-opacity':1
    }
}

const distStyle = {
    id:'llg-fill',
    type:'fill',
    paint:{
        'fill-color':'orange',
        'fill-outline-color':'white',
        'fill-opacity':1
    }
}