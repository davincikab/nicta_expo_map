import React, { act, useMemo, useState } from 'react'

import { Mobile, Broadcast } from '../constants';
import LLGData from "../assets/boundary_mapping.json";

export default function Sidebar({ 
    isOpen, sheetData, setIsOpen, activeTab, setActiveTab, mapState, boundaryMapping, boundaryMappingDist, 
    activeCoverages, nationalCoverage
}) {
    const getClassName = (tab) => {
        let tabClassName = activeTab == tab ? "text-white bg-[#2c75d6] active" : "hover:text-gray-600 hover:bg-gray-50";
        tabClassName += " inline-block p-2";

        return tabClassName;
    }

    

    const { activeProvince, activeDistrict, } = mapState;

    const provinces = Object.keys(boundaryMapping);
    const districts = useMemo(() => {
        return activeProvince ? boundaryMapping[activeProvince.properties.Name]['Dist'] : [];
    }, [activeProvince, boundaryMapping]);

    const llgs = useMemo(() => {
        return activeDistrict ? boundaryMappingDist[activeDistrict.properties.Name]['llg'] : [];
    }, [activeDistrict, boundaryMappingDist]);

    const getAreaCovered = (name, area) => {
        let ftArea = LLGData.filter(entry => {
            let values = [entry.LLG, entry.District, entry.Province];

            return values.includes(name);
        }).reduce((a, b) => {
            a += b.Shape_Area || 0;
            return a;
        }, 0);

        if(ftArea == 0) {
            console.log(name, area);
        }


        return ((area * 100)/ftArea).toFixed(2);
    }

    const getPopCovered = (name, population) => {
       let ftPop = LLGData.filter(entry => {
            let values = [entry.LLG, entry.District, entry.Province];

            return values.includes(name);
        }).reduce((a, b) => {
            a += b.Totpop2021_sum || 0;
            return a;
        }, 0);

        return ((population * 100)/ftPop).toFixed(2);
    }

    // console.log(activeProvince);
    // console.log(BoundaryMapping[]);
    let coveragesData = {};
    activeCoverages.forEach(coverage => {
        let sheetName = `${coverage}_${(!activeProvince ? "Prov" : llgs.length ? "llg" : "Dist")}`;
        let data = sheetData[sheetName];

        if(activeDistrict) {
            let distName = activeDistrict.properties.Name;
            let distLLgs = boundaryMappingDist[distName] ? boundaryMappingDist[distName]['llg'] : [];
            data = distLLgs.map(item => {
                let entry = sheetData[sheetName].find(info => info['LLGNAME'] == item);

                if(item.includes("Moresby")) {
                    entry = sheetData[sheetName.replace("llg", "Dist")].find(info => info['DISTNAME'] == item);
                }
                
                if(!entry) {
                    return {
                        "LLGNAME": item,
                        "Area": item.includes("Moresby") ? 100 : 0,
                        "Totpop2021_sum": item.includes("Moresby") ? 100 : 0,
                    }
                }

                return {...entry};
            });

        } else if(activeProvince) {
            // return sheetData[sheetName].filter(item => item['']);
            let provName = activeProvince.properties.Name;
            let provDists = boundaryMapping[provName] ? boundaryMapping[provName]['Dist'] : [];
            
            
            data = provDists.map(dist => {
                let entry = sheetData[sheetName].find(info => info['DISTNAME'] == dist);
                if(!entry) {
                    return {
                        "DISTNAME": dist,
                        "Area": 0,
                        "Totpop2021_sum": 0
                    }
                }

                return {...entry};
            });

            // sheetData[sheetName].filter(item => provDists.includes(item['DISTNAME']));
        }

        coveragesData[sheetName] = data;
    });


    return (    
        <div className={(isOpen ? 'right-0' : 'r-[-35vw] top-0') + " overflow-y-auto absolute h-full max-h-[calc(100vh-80px)] w-[35vw] bg-white" }>

            <button className='absolute z-[1] left-[-50px] top-12 bg-white px-2 py-1 text-black' onClick={() => setIsOpen(!isOpen)}>
                { isOpen ? "Open" : "Close" }
            </button>

            <div className="tabs w-full">
                <ul className="flex flex-wrap text-sm font-medium text-center text-gray-500 border-b border-gray-200">
                    <li className="me-2 mx-0" onClick={() => setActiveTab("Mobile")}>
                        <a href="#" aria-current="page" className={getClassName("Mobile")} >Mobile</a>
                    </li>
                    <li className="me-2 mx-0" onClick={() => setActiveTab("Broadcast")}>
                        <a href="#" className={getClassName("Broadcast")} >Broadcast</a>
                    </li>

                  
                </ul>
            </div>

            {
                !activeProvince ? (
                    <div className="p-4 text-black border-b border-gray-200">
                        <h2 className='font-bold text-lg mb-2'>National Coverage</h2>
                        <div className="flex gap-x-4 w-full">

                        
                        {
                            Object.keys(nationalCoverage).map(coverages => {
                                let coverageData = nationalCoverage[coverages];
                                return (
                                    <div className="mb-4 flex-1" key={coverages}>
                                        <h3 className='font-semibold mb-1 uppercase bg-gray-300'>{coverages}</h3>

                                        { 
                                            Object.keys(coverageData).map(coverage => (
                                                <div className="mb-4 text-left" key={coverage}>
                                                    <h3 className='font-semibold mb-1 capitalize'> {coverage}</h3>  
                                                    <p className='text-sm flex justify-between bg-gray-50 p-1'>
                                                        Area Coverage: 
                                                        <span className='font-semibold'>
                                                            {coverageData[coverage] ? coverageData[coverage].areaCoverage : "0"} %
                                                        </span>
                                                    </p>

                                                    <p className='text-sm flex justify-between bg-gray-50 p-1 my-1'>
                                                        Population Coverage: 
                                                        <span className='font-semibold'>
                                                            {coverageData[coverage] ? coverageData[coverage].popCoverage : "0"} %
                                                        </span>
                                                    </p>
                                                </div>
                                            )) 
                                        }
                                    </div>
                                )
                            })
                        }

                        </div>
                        
                    </div>
                ) : null
            }

            <div className="body text-black p-4">
                <div className="flex text-lg p-2 font-semibold my-1 mb-2">
                    <h2>{activeDistrict ? (activeDistrict.properties.Name + ",") : "  "}</h2>
                    <h2 className='mx-2'>{activeProvince ? (activeProvince.properties.Name.replace("Province", "") + " Province ") : " "}</h2>
                </div>
                
                
                {!activeProvince ? (
                    <p className='mb-4 text-lg'>Showing data for all provinces</p>
                ) : null}

                {activeCoverages.map(coverage => (
                    <div className="relative overflow-y-auto max-h-[80vh]" key={coverage}>
                        <h2 className='my-4 font-bold'>{activeTab} {coverage}</h2>
                        <table className="w-full text-sm text-left rtl:text-right text-gray-500" >
                            <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 ">
                                <tr>
                                    <th scope="col" className="px-6 py-3">
                                        Name
                                    </th>
                                    <th scope="col" className="px-6 py-3">
                                        Area Covered
                                    </th>
                                    <th scope="col" className="px-6 py-3">
                                        Population Covered
                                    </th>
                                </tr>
                            </thead>
                            {Object.keys(sheetData).length ? <tbody>
                                
                                   {coveragesData[`${coverage}_${(!activeProvince ? "Prov" : llgs.length ? "llg" : "Dist")}`].map((item, index) => {
                                        return (
                                            <tr className="bg-white border-b dark:bg-gray-800 dark:border-gray-700 border-gray-200" key={index}>
                                                <th scope="row" className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white">
                                                    {item['PROVNAME'] || item['DISTNAME'] || item['LLGNAME']}
                                                </th>
                                                <td className="px-6 py-4">
                                                    {getAreaCovered((item['PROVNAME'] || item['DISTNAME'] || item['LLGNAME']), item["Area"])} %
                                                </td>
                                                <td className="px-6 py-4">
                                                    {getPopCovered((item['PROVNAME'] || item['DISTNAME'] || item['LLGNAME']), item["Totpop2021_sum"])} %
                                                </td>
                                            </tr>
                                        );
                                    })
                                }                                                     
                            </tbody> : <tbody></tbody> }
                        </table>
                    </div>
                ))}

            </div>
            
        </div>
    )
}



// custom static map
// graphs with summary
// tables