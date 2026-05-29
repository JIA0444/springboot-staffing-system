package com.attendance.mapper;

import com.attendance.entity.Employee;
import com.attendance.vo.EmployeeVO;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface EmployeeMapper extends BaseMapper<Employee> {
    List<EmployeeVO> listEmpWithDeptAndRole();
}