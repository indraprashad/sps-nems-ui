/**
 * Mock ZESt directory (FRD 6.1). `zestStatus` drives the scheduled re-verification demo:
 * active | separated | transferred | long_leave.
 * All names are fictional sample data.
 */
export const ZEST = [
  { empId: '20190101', name: 'Karma Wangchuk', agency: 'Bhutan Food and Drug Authority', division: 'SPS National Enquiry Point', designation: 'Chief Regulatory Officer', mobile: '17110101', zestStatus: 'active' },
  { empId: '20200202', name: 'Pema Choden', agency: 'Bhutan Food and Drug Authority', division: 'SPS National Enquiry Point', designation: 'Deputy Chief Regulatory Officer', mobile: '17220202', zestStatus: 'active' },
  { empId: '20210303', name: 'Sonam Dorji', agency: 'Bhutan Food and Drug Authority', division: 'Food Safety Division', designation: 'Regulatory Officer', mobile: '17330303', zestStatus: 'active' },
  { empId: '20220404', name: 'Tashi Lhamo', agency: 'Bhutan Food and Drug Authority', division: 'Plant Biosecurity Section', designation: 'Regulatory Officer', mobile: '17440404', zestStatus: 'long_leave' },
  { empId: '20230505', name: 'Dechen Wangmo', agency: 'Bhutan Food and Drug Authority', division: 'Planning & Policy', designation: 'Planning Officer', mobile: '17550505', zestStatus: 'active' },
  { empId: '20240606', name: 'Ugyen Tenzin', agency: 'Bhutan Food and Drug Authority', division: 'Animal Biosecurity Section', designation: 'Assistant Regulatory Officer', mobile: '17660606', zestStatus: 'active' },
  { empId: '20210455', name: 'Kinley Om', agency: 'Bhutan Food and Drug Authority', division: 'Food Safety Division', designation: 'Laboratory Officer', mobile: '17770455', zestStatus: 'active' },
  { empId: '20220321', name: 'Choki Wangmo', agency: 'Bhutan Food and Drug Authority', division: 'Plant Biosecurity Section', designation: 'Regulatory Officer', mobile: '17880321', zestStatus: 'active' },
  { empId: '20150909', name: 'Namgay Dorji', agency: 'Department of Trade', division: 'Trade Policy', designation: 'Trade Officer', mobile: '17990909', zestStatus: 'active' },
  { empId: '20180777', name: 'Jigme Namgyel', agency: 'Bhutan Food and Drug Authority', division: 'Legal Unit', designation: 'Legal Officer', mobile: '17100777', zestStatus: 'separated' },
];

export const findZest = (empId) => ZEST.find((z) => z.empId === String(empId).trim());
