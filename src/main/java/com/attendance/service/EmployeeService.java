package com.attendance.service;

import com.attendance.entity.Employee;
import com.attendance.vo.EmployeeVO;
import com.baomidou.mybatisplus.extension.service.IService;

import java.util.List;

public interface EmployeeService extends IService<Employee>{
    List<EmployeeVO> listEmpWithDeptAndRole();



}
