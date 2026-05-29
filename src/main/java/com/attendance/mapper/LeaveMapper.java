package com.attendance.mapper;

import com.attendance.entity.Leave;
import com.attendance.vo.LeaveVO;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface LeaveMapper extends BaseMapper<Leave> {
    List<LeaveVO> listLeaveWithEmp();
}